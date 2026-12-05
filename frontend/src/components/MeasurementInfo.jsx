import StatusBadge from "./StatusBadge.jsx";
import { formatDateTime, formatGrams } from "../utils/format.js";

// Sdílený panel posledního měření zdroje vážicího místa.
// Hrubá hmotnost, čas pořízení, kvalita a ruční obnovení (measurement/getLatest).

export default function MeasurementInfo({
  weighingPointId,
  measuredWeight = null,
  measuredAt = null,
  measurementQuality = null,
  isFresh = false,
  refreshing = false,
  onRefresh
}) {
  return (
    <div className="measurement" data-weighing-point-id={weighingPointId}>
      <div className="measurement__header">
        <strong>Poslední měření</strong>
        <button type="button" className="btn btn--ghost btn--small" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? "Načítám…" : "↻ Obnovit měření"}
        </button>
      </div>

      <dl className="facts">
        <dt>Hrubá hmotnost</dt>
        <dd className="measurement__weight">{formatGrams(measuredWeight, "Měření nedostupné")}</dd>
        <dt>Čas pořízení</dt>
        <dd>{formatDateTime(measuredAt)}</dd>
        <dt>Kvalita</dt>
        <dd>
          <StatusBadge type="quality" value={measurementQuality} />
        </dd>
      </dl>

      {measuredAt && !isFresh && <p className="panel panel--warning">Měření je staré – počkejte na nové.</p>}
    </div>
  );
}
