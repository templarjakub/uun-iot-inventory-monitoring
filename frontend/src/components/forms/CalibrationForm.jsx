import { useState } from "react";
import MeasurementInfo from "../MeasurementInfo.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { productCalibrateUnitWeight } from "../../api/commands.js";
import { getWarnings } from "../../api/client.js";
import { formatGrams } from "../../utils/format.js";

// Kalibrace průměrné hmotnosti kusu ze známého počtu kusů (BUC-06).
// unitWeight = (measuredWeight - tareWeight) / sampleCount

/** Náhled výpočtu, nebo null, pokud ho nelze spočítat. */
export function computeUnitWeight({
  sampleCount,
  measuredWeight,
  tareWeight,
  measurementQuality,
  isFresh,
  measuredAt = null,
  configurationValidFrom = null
}) {
  const countValid = Number.isInteger(sampleCount) && sampleCount >= 1;
  const isAfterConfig =
    !configurationValidFrom ||
    (measuredAt !== null && new Date(measuredAt).getTime() >= new Date(configurationValidFrom).getTime());
  const usable =
    measuredWeight !== null &&
    measuredWeight !== undefined &&
    tareWeight !== null &&
    tareWeight !== undefined &&
    measurementQuality === "validAndStable" &&
    isFresh === true &&
    isAfterConfig;
  if (!countValid || !usable) return null;
  const net = measuredWeight - tareWeight;
  if (net <= 0) return null;
  return Math.round((net / sampleCount) * 1000) / 1000;
}

export default function CalibrationForm({
  weighingPointId,
  productName,
  weighingPointName,
  tareWeight,
  configurationValidFrom = null,
  measuredWeight = null,
  measuredAt = null,
  measurementQuality = null,
  isFresh = false,
  refreshing = false,
  onRefresh,
  onCalibrate
}) {
  const [sampleRaw, setSampleRaw] = useState("");
  const { submit, pending, error, result } = useSubmit(productCalibrateUnitWeight);

  const sampleCount = sampleRaw === "" ? null : Number(sampleRaw);
  const countValid = Number.isInteger(sampleCount) && sampleCount >= 1;
  const predatesConfig =
    Boolean(configurationValidFrom) &&
    measuredAt !== null &&
    new Date(measuredAt).getTime() < new Date(configurationValidFrom).getTime();
  const netWeight = measuredWeight !== null && tareWeight !== null ? measuredWeight - tareWeight : null;
  const unitWeight = computeUnitWeight({
    sampleCount,
    measuredWeight,
    tareWeight,
    measurementQuality,
    isFresh,
    measuredAt,
    configurationValidFrom
  });
  const canCalibrate = unitWeight !== null && !pending;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canCalibrate) return;
    const dtoOut = await submit({ weighingPointId, sampleCount });
    if (dtoOut) onCalibrate?.(dtoOut);
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="grid-2 grid-2--tight">
        <div className="info-panel">
          <span className="info-panel__label">Produkt</span>
          <span className="info-panel__value">{productName}</span>
        </div>
        <div className="info-panel">
          <span className="info-panel__label">Vážicí místo (tára {formatGrams(tareWeight)})</span>
          <span className="info-panel__value">{weighingPointName}</span>
        </div>
      </div>

      <p className="instruction">Do krabičky vložte známý počet kusů a počkejte na stabilní měření.</p>

      <label className="field">
        <span className="field__label">Počet kusů ve vzorku *</span>
        <input
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          value={sampleRaw}
          placeholder="např. 10"
          onChange={(e) => setSampleRaw(e.target.value)}
          aria-invalid={sampleRaw !== "" && !countValid}
          autoFocus
        />
        {sampleRaw !== "" && !countValid && <span className="field__error">Zadejte kladné celé číslo.</span>}
      </label>

      <MeasurementInfo
        weighingPointId={weighingPointId}
        measuredWeight={measuredWeight}
        measuredAt={measuredAt}
        measurementQuality={measurementQuality}
        isFresh={isFresh}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />

      {predatesConfig && (
        <p className="panel panel--warning">
          Poslední měření bylo pořízeno před poslední změnou konfigurace místa – po vložení vzorku obnovte měření.
        </p>
      )}

      {netWeight !== null && netWeight <= 0 && (
        <p className="panel panel--warning">Čistá hmotnost vzorku není kladná – je v krabičce vzorek?</p>
      )}

      {unitWeight !== null && (
        <div className="calc">
          ({formatGrams(measuredWeight)} − {formatGrams(tareWeight)}) / {sampleCount} ks ={" "}
          <strong>{formatGrams(unitWeight)}</strong> na kus
        </div>
      )}

      <ErrorPanel error={error} title="Kalibraci se nepodařilo uložit" />
      <WarningList warnings={getWarnings(result)} />
      {result && !error && (
        <p className="panel panel--success">
          Uložena hmotnost kusu <strong>{formatGrams(result.unitWeight)}</strong> pro {result.productName}.
        </p>
      )}

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canCalibrate}>
          {pending ? "Ukládám…" : "Uložit kalibraci"}
        </button>
      </div>
    </form>
  );
}
