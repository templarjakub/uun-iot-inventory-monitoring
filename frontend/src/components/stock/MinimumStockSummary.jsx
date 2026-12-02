import StatusBadge from "../StatusBadge.jsx";
import { formatNumber } from "../../utils/format.js";

// Panel „Porovnání za celý produkt“ (BUC-14), např. „40 < 50 → produkt pod minimem“.

export default function MinimumStockSummary({
  stockEstimate = null,
  minimumStock = null,
  minimumStockStatus = "unverifiable"
}) {
  let content;

  if (minimumStockStatus === "notSet") {
    content = <p>Minimum nenastaveno</p>;
  } else if (minimumStockStatus === "unverifiable") {
    content = <p>Minimum nelze ověřit – odhad zásoby není k dispozici.</p>;
  } else {
    const below = minimumStockStatus === "belowMinimum";
    content = (
      <p className="comparison">
        <strong>{formatNumber(stockEstimate)}</strong>
        <span className="comparison__op">{below ? "<" : "≥"}</span>
        <strong>{formatNumber(minimumStock)}</strong>
        <span className="comparison__arrow">→</span>
        <span>{below ? "produkt pod minimem" : "zásoba v pořádku"}</span>
      </p>
    );
  }

  return (
    <section className="section">
      <div className="section__title-row">
        <h2>Porovnání za celý produkt</h2>
        <StatusBadge type="minimumStock" value={minimumStockStatus} />
      </div>
      <div className={`panel ${minimumStockStatus === "belowMinimum" ? "panel--danger" : ""}`}>
        {content}
      </div>
    </section>
  );
}
