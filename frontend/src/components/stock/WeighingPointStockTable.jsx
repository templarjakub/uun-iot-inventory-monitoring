import { Link } from "react-router-dom";
import StatusBadge from "../StatusBadge.jsx";
import { useProfile } from "../../context/ProfileContext.jsx";
import { formatDateTime, formatPieces, isMissing } from "../../utils/format.js";

// Vážicí místa vybraného produktu (BUC-13).
// Sloupce: Vážicí místo, Odhad zásoby, Stav měření, Čas pořízení.

const UNKNOWN_STATUSES = ["waitingForMeasurement", "incompleteConfig"];

function renderStockEstimate(point) {
  if (isMissing(point.stockEstimate) || UNKNOWN_STATUSES.includes(point.measurementStatus)) {
    return "Neznámá";
  }
  return formatPieces(point.stockEstimate);
}

export default function WeighingPointStockTable({ weighingPointList = [], productName }) {
  const { isAuthority } = useProfile();

  return (
    <section className="section">
      <h2>Vážicí místa – {productName}</h2>

      {weighingPointList.length === 0 ? (
        <p className="panel panel--info">Produkt nemá přiřazená místa – zásoba neznámá</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Vážicí místo</th>
                <th className="num">Odhad zásoby</th>
                <th>Stav měření</th>
                <th>Čas pořízení</th>
                {isAuthority && <th aria-label="Akce" />}
              </tr>
            </thead>
            <tbody>
              {weighingPointList.map((point) => (
                <tr key={point.weighingPointId}>
                  <td>
                    <div className="cell-title">{point.weighingPointName}</div>
                    <div className="muted small">{point.weighingPointId}</div>
                  </td>
                  <td className="num">{renderStockEstimate(point)}</td>
                  <td>
                    <StatusBadge type="measurement" value={point.measurementStatus} />
                  </td>
                  <td>{formatDateTime(point.measuredAt)}</td>
                  {isAuthority && (
                    <td className="actions">
                      <Link
                        to={`/weighingPointDetail?weighingPointId=${encodeURIComponent(point.weighingPointId)}`}
                      >
                        Detail místa
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
