import StatusBadge from "../StatusBadge.jsx";
import { LinkButton } from "../ui.jsx";
import { formatGrams } from "../../utils/format.js";

// Záložka Vážicí místa (configuration?tab=weighingPoints).

export default function WeighingPointList({ weighingPointList = [], productList = [] }) {
  const productName = (id) => productList.find((p) => p.productId === id)?.productName ?? id;

  return (
    <>
      <div className="toolbar">
        <LinkButton to="/weighingPointDetail" variant="primary">
          + Nové vážicí místo
        </LinkButton>
      </div>

      {weighingPointList.length === 0 ? (
        <p className="panel panel--info">Zatím nejsou evidována žádná vážicí místa</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Vážicí místo</th>
                <th>Produkt</th>
                <th>Zdroj měření</th>
                <th className="num">Tára</th>
                <th>Stav měření</th>
                <th aria-label="Akce" />
              </tr>
            </thead>
            <tbody>
              {weighingPointList.map((wp) => {
                const q = `weighingPointId=${encodeURIComponent(wp.weighingPointId)}`;
                return (
                  <tr key={wp.weighingPointId}>
                    <td>
                      <div className="cell-title">{wp.weighingPointName}</div>
                      <div className="muted small">{wp.weighingPointId}</div>
                    </td>
                    <td>{wp.productId ? productName(wp.productId) : <span className="muted">Nepřiřazen</span>}</td>
                    <td>{wp.sourceId ? <code>{wp.sourceId}</code> : <span className="muted">Neznámý</span>}</td>
                    <td className="num">{formatGrams(wp.tareWeight, "Neověřena")}</td>
                    <td>
                      <StatusBadge type="measurement" value={wp.measurementStatus} />
                    </td>
                    <td className="actions">
                      <LinkButton to={`/weighingPointDetail?${q}`}>Upravit</LinkButton>
                      <LinkButton to={`/weighingPointProduct?${q}`}>Přiřadit produkt</LinkButton>
                      <LinkButton
                        to={`/weighingPointTare?${q}`}
                        disabled={!wp.sourceId}
                        title={wp.sourceId ? undefined : "Místo nemá přiřazený zdroj měření"}
                      >
                        Tára
                      </LinkButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
