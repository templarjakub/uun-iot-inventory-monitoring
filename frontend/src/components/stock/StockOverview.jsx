import { Link } from "react-router-dom";
import { useLoad } from "../../api/useCommand.js";
import { stockOverviewLoad } from "../../api/commands.js";
import { useProfile } from "../../context/ProfileContext.jsx";
import { ErrorPanel, Loader } from "../ui.jsx";
import ProductStockTable from "./ProductStockTable.jsx";
import WeighingPointStockTable from "./WeighingPointStockTable.jsx";
import MinimumStockSummary from "./MinimumStockSummary.jsx";

// Kontejner route stockOverview (BUC-13, BUC-14).
// Zavolá stockOverview/load, ukáže tabulku produktů a po výběru produktu
// detail jeho vážicích míst a porovnání s minimem.

const EMPTY_DTO_IN = {};

export default function StockOverview({ selectedProductId = null, onSelectProduct }) {
  const { isAuthority } = useProfile();
  const { data, error, loading, reload } = useLoad(stockOverviewLoad, EMPTY_DTO_IN);

  if (loading && !data) return <Loader text="Načítám přehled zásob…" />;
  if (error) return <ErrorPanel error={error} onRetry={reload} title="Přehled zásob se nepodařilo načíst" />;

  const productList = data?.productList ?? [];
  const selectedProduct = productList.find((p) => p.productId === selectedProductId) ?? null;

  if (productList.length === 0) {
    return (
      <div className="panel panel--info">
        <p>Zatím nejsou evidovány žádné produkty</p>
        {isAuthority && <Link to="/productCreate">Založit první produkt</Link>}
      </div>
    );
  }

  return (
    <>
      <div className="toolbar">
        <button type="button" className="btn btn--ghost" onClick={reload} disabled={loading}>
          {loading ? "Obnovuji…" : "↻ Obnovit"}
        </button>
      </div>

      <ProductStockTable
        productList={productList}
        selectedProductId={selectedProductId}
        onSelect={onSelectProduct}
      />

      {selectedProductId && !selectedProduct && (
        <p className="panel panel--warning">Produkt {selectedProductId} nebyl nalezen.</p>
      )}

      {selectedProduct && (
        <div className="detail">
          <div className="detail__header">
            <h2>{selectedProduct.productName}</h2>
            {isAuthority && (
              <Link
                className="btn btn--ghost"
                to={`/productDetail?productId=${encodeURIComponent(selectedProduct.productId)}`}
              >
                Upravit produkt
              </Link>
            )}
          </div>

          <WeighingPointStockTable
            weighingPointList={selectedProduct.weighingPointList}
            productName={selectedProduct.productName}
          />

          <MinimumStockSummary
            stockEstimate={selectedProduct.stockEstimate}
            minimumStock={selectedProduct.minimumStock}
            minimumStockStatus={selectedProduct.minimumStockStatus}
          />
        </div>
      )}
    </>
  );
}
