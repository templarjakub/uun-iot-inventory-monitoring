import { useState } from "react";
import StatusBadge from "../StatusBadge.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { productCreate, productUpdate } from "../../api/commands.js";
import { getWarnings } from "../../api/client.js";

// Formulář produktu (BUC-01 / BUC-02).
// mode="create" → product/create, mode="edit" → product/update.

const NAME_MAX = 200;

/** Prázdný vstup = null (minimum nenastaveno); jinak číslo. */
function parseMinimum(raw) {
  if (raw === "" || raw === null || raw === undefined) return null;
  return Number(raw);
}

function isValidMinimum(raw) {
  const value = parseMinimum(raw);
  return value === null || (Number.isInteger(value) && value >= 0);
}

export default function ProductForm({
  mode = "create",
  productId = null,
  productName: initialName = "",
  minimumStock: initialMinimum = null,
  minimumStockStatus: initialStatus = null,
  onSave
}) {
  const isEdit = mode === "edit";
  const [productName, setProductName] = useState(initialName);
  const [minimumRaw, setMinimumRaw] = useState(initialMinimum === null ? "" : String(initialMinimum));
  const [savedMinimum, setSavedMinimum] = useState(initialMinimum);
  const [minimumStockStatus, setMinimumStockStatus] = useState(initialStatus);

  const { submit, pending, error, result } = useSubmit(isEdit ? productUpdate : productCreate);

  const trimmedName = productName.trim();
  const nameValid = trimmedName.length >= 1 && trimmedName.length <= NAME_MAX;
  const minimumValid = !isEdit || isValidMinimum(minimumRaw);
  const canSave = nameValid && minimumValid && !pending;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave) return;

    const dtoIn = isEdit
      ? { productId, productName: trimmedName, minimumStock: parseMinimum(minimumRaw) }
      : { productName: trimmedName };

    const dtoOut = await submit(dtoIn);
    if (!dtoOut) return;

    if (isEdit) {
      setSavedMinimum(dtoOut.minimumStock ?? null);
      setMinimumStockStatus(dtoOut.minimumStockStatus ?? null);
    }
    onSave?.(dtoOut);
  };

  const showStatusBadge = isEdit && savedMinimum !== null && minimumStockStatus !== null;

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {isEdit && (
        <div className="info-panel">
          <span className="info-panel__label">Identifikátor produktu</span>
          <span className="info-panel__value">{productId}</span>
        </div>
      )}

      <label className="field">
        <span className="field__label">Název produktu *</span>
        <input
          type="text"
          value={productName}
          maxLength={NAME_MAX}
          placeholder="např. Šroub M6 × 20 mm"
          onChange={(e) => setProductName(e.target.value)}
          autoFocus={!isEdit}
        />
        <span className="field__hint">
          {trimmedName.length}/{NAME_MAX} znaků
        </span>
      </label>

      {isEdit ? (
        <label className="field">
          <span className="field__label">Minimální zásoba (ks)</span>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={minimumRaw}
            placeholder="Nenastaveno"
            onChange={(e) => setMinimumRaw(e.target.value)}
            aria-invalid={!minimumValid}
          />
          {!minimumValid ? (
            <span className="field__error">Zadejte nezáporné celé číslo, nebo pole nechte prázdné.</span>
          ) : (
            <span className="field__hint">Minimum za celý produkt. Prázdné pole = nenastaveno.</span>
          )}
        </label>
      ) : (
        <div className="info-panel info-panel--muted">Minimum se nastavuje v úpravě produktu.</div>
      )}

      {showStatusBadge && (
        <div className="field">
          <span className="field__label">Stav minima</span>
          <StatusBadge type="minimumStock" value={minimumStockStatus} />
        </div>
      )}

      <ErrorPanel error={error} title="Produkt se nepodařilo uložit" />
      <WarningList warnings={getWarnings(result)} />

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canSave}>
          {pending ? "Ukládám…" : "Uložit produkt"}
        </button>
      </div>
    </form>
  );
}
