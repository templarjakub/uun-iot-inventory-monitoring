import { useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../StatusBadge.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { weighingPointAssignProduct } from "../../api/commands.js";
import { getWarnings, hasWarning } from "../../api/client.js";
import { formatGrams } from "../../utils/format.js";

// Přiřazení jednoho aktuálního produktu k vážicímu místu (BUC-04).

export default function AssignProductForm({
  weighingPointId,
  weighingPointName,
  productId = null,
  productList = [],
  tareWeight = null,
  measurementStatus = "waitingForMeasurement",
  onAssign
}) {
  const [selectedId, setSelectedId] = useState(productId ?? "");
  // stav uložený na backendu – po úspěšném přiřazení ho přepíšeme z dtoOut
  const [saved, setSaved] = useState({ productId, tareWeight, measurementStatus });
  const { submit, pending, error, result } = useSubmit(weighingPointAssignProduct);

  const selectedProduct = productList.find((p) => p.productId === selectedId) ?? null;
  const unitWeight = selectedProduct?.unitWeight ?? null;
  const canAssign = selectedId !== "" && selectedId !== saved.productId && !pending;

  const basisVerified = saved.tareWeight !== null && unitWeight !== null;
  const warnedByBackend = hasWarning(result, "incompleteCalibrationOrTare");
  const q = `weighingPointId=${encodeURIComponent(weighingPointId)}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canAssign) return;
    const dtoOut = await submit({ weighingPointId, productId: selectedId });
    if (!dtoOut) return;
    setSaved({
      productId: dtoOut.productId,
      tareWeight: dtoOut.tareWeight ?? null,
      measurementStatus: dtoOut.measurementStatus
    });
    onAssign?.(dtoOut);
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="info-panel">
        <span className="info-panel__label">Vážicí místo</span>
        <span className="info-panel__value">
          {weighingPointName} <span className="muted">({weighingPointId})</span>
        </span>
      </div>

      <label className="field">
        <span className="field__label">Produkt v krabičce *</span>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          <option value="">— vyberte produkt —</option>
          {productList.map((p) => (
            <option key={p.productId} value={p.productId}>
              {p.productName} ({p.productId}){p.productId === saved.productId ? " – aktuální" : ""}
            </option>
          ))}
        </select>
        {saved.productId && selectedId !== saved.productId && selectedId !== "" && (
          <span className="field__hint">
            Po změně produktu se stará měření oddělí od nového obsahu krabičky.
          </span>
        )}
      </label>

      <dl className="facts">
        <dt>Tára krabičky</dt>
        <dd>{formatGrams(saved.tareWeight, "Neověřena")}</dd>
        <dt>Hmotnost kusu</dt>
        <dd>{selectedProduct ? formatGrams(unitWeight, "Nekalibrováno") : "—"}</dd>
        <dt>Stav měření</dt>
        <dd>
          <StatusBadge type="measurement" value={saved.measurementStatus} />
        </dd>
      </dl>

      {(!basisVerified || warnedByBackend) && (
        <p className="panel panel--warning">Tára / kalibrace není ověřena, odhad nelze potvrdit.</p>
      )}

      <ErrorPanel error={error} title="Produkt se nepodařilo přiřadit" />
      <WarningList warnings={getWarnings(result).filter((w) => w.code !== "incompleteCalibrationOrTare")} />
      {result && !error && <p className="panel panel--success">Produkt přiřazen.</p>}

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canAssign}>
          {pending ? "Ukládám…" : "Přiřadit produkt"}
        </button>
        {saved.tareWeight === null && (
          <Link className="btn" to={`/weighingPointTare?${q}`}>
            Nastavit táru
          </Link>
        )}
        {selectedId === saved.productId && selectedProduct && unitWeight === null && (
          <Link
            className="btn"
            to={`/productCalibration?productId=${encodeURIComponent(selectedProduct.productId)}&${q}`}
          >
            Kalibrovat produkt
          </Link>
        )}
      </div>
    </form>
  );
}
