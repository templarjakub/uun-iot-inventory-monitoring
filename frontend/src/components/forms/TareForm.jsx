import MeasurementInfo from "../MeasurementInfo.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { weighingPointConfirmTare } from "../../api/commands.js";
import { getWarnings } from "../../api/client.js";
import { formatDateTime, formatGrams } from "../../utils/format.js";

// Potvrzení táry z aktuálního měření prázdné krabičky (BUC-05).

/** Měření je použitelné pro táru: existuje, je čerstvé, validAndStable a nezáporné. */
export function isUsableForTare({ measuredWeight, measurementQuality, isFresh }) {
  return (
    measuredWeight !== null &&
    measuredWeight !== undefined &&
    isFresh === true &&
    measurementQuality === "validAndStable" &&
    measuredWeight >= 0
  );
}

export default function TareForm({
  weighingPointId,
  weighingPointName,
  measurementId = null,
  measuredWeight = null,
  measuredAt = null,
  measurementQuality = null,
  isFresh = false,
  refreshing = false,
  onRefresh,
  onConfirm
}) {
  const { submit, pending, error, result } = useSubmit(weighingPointConfirmTare);
  const usable = isUsableForTare({ measuredWeight, measurementQuality, isFresh });
  const proposedTare = usable ? measuredWeight : null;

  const handleConfirm = async () => {
    if (!usable || pending) return;
    const dtoIn = { weighingPointId };
    if (measurementId) dtoIn.measurementId = measurementId;
    const dtoOut = await submit(dtoIn);
    if (dtoOut) onConfirm?.(dtoOut);
  };

  return (
    <div className="form">
      <div className="info-panel">
        <span className="info-panel__label">Vážicí místo</span>
        <span className="info-panel__value">
          {weighingPointName} <span className="muted">({weighingPointId})</span>
        </span>
      </div>

      <p className="instruction">Položte prázdnou krabičku na místo a počkejte na stabilní měření.</p>

      <MeasurementInfo
        weighingPointId={weighingPointId}
        measuredWeight={measuredWeight}
        measuredAt={measuredAt}
        measurementQuality={measurementQuality}
        isFresh={isFresh}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />

      <div className="info-panel">
        <span className="info-panel__label">Navržená tára</span>
        <span className="info-panel__value">{formatGrams(proposedTare, "Nelze navrhnout – měření není použitelné")}</span>
      </div>

      <ErrorPanel error={error} title="Táru se nepodařilo potvrdit" />
      <WarningList warnings={getWarnings(result)} />
      {result && !error && (
        <p className="panel panel--success">
          Tára uložena: <strong>{formatGrams(result.tareWeight)}</strong> (měření z{" "}
          {formatDateTime(result.measuredAt)}).
        </p>
      )}

      <div className="form__actions">
        <button type="button" className="btn btn--primary" disabled={!usable || pending} onClick={handleConfirm}>
          {pending ? "Ukládám…" : "Potvrdit táru"}
        </button>
      </div>
    </div>
  );
}
