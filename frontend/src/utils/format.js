// Formátovací pomocníci.
// Zásada ze specifikace: chybějící hodnota se NIKDY nezobrazí jako 0.

const dateTimeFormat = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit"
});

const numberFormat = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 });

export function isMissing(value) {
  return value === null || value === undefined || Number.isNaN(value);
}

/** Datum a čas, při chybějící hodnotě `fallback` (výchozí „Neznámý“). */
export function formatDateTime(iso, fallback = "Neznámý") {
  if (!iso) return fallback;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? fallback : dateTimeFormat.format(d);
}

/** Číslo s českým formátem, při chybějící hodnotě `fallback`. */
export function formatNumber(value, fallback = "Neznámá") {
  return isMissing(value) ? fallback : numberFormat.format(value);
}

/** Počet kusů, např. „40 ks“. */
export function formatPieces(value, fallback = "Neznámá") {
  return isMissing(value) ? fallback : `${numberFormat.format(value)} ks`;
}

/** Hmotnost v gramech, např. „100 g“. */
export function formatGrams(value, fallback = "Měření nedostupné") {
  return isMissing(value) ? fallback : `${numberFormat.format(value)} g`;
}
