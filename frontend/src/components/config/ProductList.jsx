import StatusBadge from "../StatusBadge.jsx";
import { LinkButton } from "../ui.jsx";
import { formatGrams, formatPieces } from "../../utils/format.js";

// Záložka Produkty (configuration?tab=products).
// Kalibrace je možná jen s místem, které má produkt přiřazený a ověřenou táru.

export function findCalibrationPoint(productId, weighingPointList) {
  return weighingPointList.find((wp) => wp.productId === productId && wp.tareWeight !== null) ?? null;
}

export default function ProductList({ productList = [], weighingPointList = [] }) {
  return (
    <>
      <div className="toolbar">
        <LinkButton to="/productCreate" variant="primary">
          + Nový produkt
        </LinkButton>
      </div>

      {productList.length === 0 ? (
        <p className="panel panel--info">Zatím nejsou evidovány žádné produkty</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Produkt</th>
                <th className="num">Hmotnost kusu</th>
                <th className="num">Minimální zásoba</th>
                <th>Stav minima</th>
                <th aria-label="Akce" />
              </tr>
            </thead>
            <tbody>
              {productList.map((p) => {
                const calibrationPoint = findCalibrationPoint(p.productId, weighingPointList);
                const q = encodeURIComponent(p.productId);
                return (
                  <tr key={p.productId}>
                    <td>
                      <div className="cell-title">{p.productName}</div>
                      <div className="muted small">{p.productId}</div>
                    </td>
                    <td className="num">{formatGrams(p.unitWeight, "Nekalibrováno")}</td>
                    <td className="num">{formatPieces(p.minimumStock, "Nenastaveno")}</td>
                    <td>
                      <StatusBadge type="minimumStock" value={p.minimumStockStatus} />
                    </td>
                    <td className="actions">
                      <LinkButton to={`/productDetail?productId=${q}`}>Upravit</LinkButton>
                      <LinkButton
                        to={
                          calibrationPoint
                            ? `/productCalibration?productId=${q}&weighingPointId=${encodeURIComponent(
                                calibrationPoint.weighingPointId
                              )}`
                            : "#"
                        }
                        disabled={!calibrationPoint}
                        title={
                          calibrationPoint
                            ? `Kalibrovat na místě ${calibrationPoint.weighingPointId}`
                            : "Produkt není přiřazen k místu s ověřenou tárou"
                        }
                      >
                        Kalibrovat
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
