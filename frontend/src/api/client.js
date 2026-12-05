// Nízkoúrovňový klient pro volání uuApp commandů backendu.
//
// - profil se posílá v hlavičce x-uu-profile
// - GET commandy posílají dtoIn v query stringu, POST v JSON těle
// - backend vrací chyby i varování v `uuAppErrorMap`, klíče mají tvar
//   "biot-inventory-main/<command>/<kód>", např.
//   "biot-inventory-main/gateway/register/gatewayAlreadyRegistered"

import { ERROR_MESSAGES, WARNING_MESSAGES } from "./errorMessages.js";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

/** Z plného klíče uuAppErrorMap vrátí jen poslední část (kód). */
export function shortCode(fullCode) {
  return String(fullCode).split("/").pop();
}

/** Vytvoří jednu položku chyby/varování; známé kódy dostanou český text. */
export function makeErrorEntry({ code, fullCode = code, type = "error", message = "", paramMap = {} }) {
  const translations = type === "warning" ? WARNING_MESSAGES : ERROR_MESSAGES;
  return {
    code,
    fullCode,
    type,
    message: translations[code] ?? message,
    backendMessage: message,
    paramMap
  };
}

/** Převede uuAppErrorMap na pole { code, fullCode, type, message, backendMessage, paramMap }. */
export function parseErrorMap(uuAppErrorMap) {
  if (!uuAppErrorMap || typeof uuAppErrorMap !== "object") return [];
  return Object.entries(uuAppErrorMap).map(([fullCode, entry]) =>
    makeErrorEntry({
      code: shortCode(fullCode),
      fullCode,
      type: entry?.type ?? "error",
      message: entry?.message ?? "",
      paramMap: entry?.paramMap ?? {}
    })
  );
}

/** Varování z úspěšné odpovědi (dtoOut.uuAppErrorMap s type = "warning"). */
export function getWarnings(dtoOut) {
  return parseErrorMap(dtoOut?.uuAppErrorMap).filter((e) => e.type === "warning");
}

/** Vrátí true, pokud dtoOut obsahuje varování s daným kódem. */
export function hasWarning(dtoOut, code) {
  return getWarnings(dtoOut).some((w) => w.code === code);
}

/**
 * Chyba commandu. `code` je krátký kód (např. "gatewayAlreadyRegistered"),
 * takže se na něj dá v UI snadno reagovat: `if (err.code === "...")`.
 */
export class ApiError extends Error {
  constructor({ status, command, errors }) {
    const main = errors.find((e) => e.type === "error") ?? errors[0];
    super(main?.message || `Volání ${command} selhalo (HTTP ${status}).`);
    this.name = "ApiError";
    this.status = status;
    this.command = command;
    this.errors = errors;
    this.code = main?.code ?? (status === 0 ? "networkError" : "unexpectedError");
    this.paramMap = main?.paramMap ?? {};
  }
}

/**
 * Zavolá command backendu.
 * @param {"GET"|"POST"} method
 * @param {string} command  např. "product/create"
 * @param {object} dtoIn
 * @param {{ profile: string, signal?: AbortSignal }} options
 */
export async function callCommand(method, command, dtoIn = {}, { profile, signal } = {}) {
  let url = `${API_BASE_URL}/${command}`;
  const init = {
    method,
    signal,
    headers: { Accept: "application/json" }
  };

  if (profile) init.headers["x-uu-profile"] = profile;

  if (method === "GET") {
    const params = new URLSearchParams();
    Object.entries(dtoIn).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.append(key, String(value));
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  } else {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(dtoIn);
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiError({
      status: 0,
      command,
      errors: [makeErrorEntry({ code: "networkError" })]
    });
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  const errors = parseErrorMap(body?.uuAppErrorMap);
  const hasError = errors.some((e) => e.type === "error");

  if (!response.ok || hasError) {
    throw new ApiError({ status: response.status, command, errors });
  }

  return body ?? {};
}
