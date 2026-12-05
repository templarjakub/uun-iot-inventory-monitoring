import StatusBadge from "../StatusBadge.jsx";
import { formatDateTime, formatPieces, isMissing } from "../../utils/format.js";

// Tabulka produktů (BUC-13/14).
// Sloupce: Název produktu, Odhad zásoby, Minimální zásoba, Stav měření, Stav minima, Čas pořízení.

function renderStockEstimate(product) {
  const { stockEstimate, measurementStatus } = product;
  if (measurementStatus === "unknown" || isMissing(stockEstimate)) return "Neznámá";
  const value = formatPieces(stockEstimate);
  if (measurementStatus === "stale" || measurementStatus === "incomplete") {
    return (
      <>
        {value} <span className="muted">(poslední)</span>
      </>
    );
  }
  return value;
}

export default function ProductStockTable({ productList = [], selectedProductId = null, onSelect }) {
  return (
    <div className="table-wrap">
      <table className="table table--clickable">
        <thead>
          <tr>
            <th>Název produktu</th>
            <th className="num">Odhad zásoby</th>
            <th className="num">Minimální zásoba</th>
            <th>Stav měření</th>
            <th>Stav minima</th>
            <th>Čas pořízení</th>
          </tr>
        </thead>
        <tbody>
          {productList.map((product) => {
            const selected = product.productId === selectedProductId;
            const below = product.minimumStockStatus === "belowMinimum";
            const classes = [selected && "is-selected", below && "is-below-minimum"]
              .filter(Boolean)
              .join(" ");

            return (
              <tr
                key={product.productId}
                className={classes}
                tabIndex={0}
                aria-selected={selected}
                onClick={() => onSelect?.(product.productId)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect?.(product.productId);
                  }
                }}
              >
                <td>
                  <div className="cell-title">{product.productName}</div>
                  <div className="muted small">{product.productId}</div>
                </td>
                <td className="num">{renderStockEstimate(product)}</td>
                <td className="num">{formatPieces(product.minimumStock, "Nenastaveno")}</td>
                <td>
                  <StatusBadge type="measurement" value={product.measurementStatus} />
                </td>
                <td>
                  <StatusBadge type="minimumStock" value={product.minimumStockStatus} />
                </td>
                <td>{formatDateTime(product.measuredAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
