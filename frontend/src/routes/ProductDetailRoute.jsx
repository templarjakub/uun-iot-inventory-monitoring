import { Link, useSearchParams } from "react-router-dom";
import ProductForm from "../components/forms/ProductForm.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { LoadGate, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad } from "../api/commands.js";
import { formatGrams } from "../utils/format.js";

// Route /productDetail?productId={productId} (BUC-02, BUC-14)
// Načte produkt z configuration/load, ukládá přes product/update.

const EMPTY_DTO_IN = {};

export default function ProductDetailRoute() {
  const [searchParams] = useSearchParams();
  const productId = searchParams.get("productId");
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);

  return (
    <>
      <PageHeader
        title="Úprava produktu"
        subtitle="Název a minimální zásoba produktu."
        actions={<Link to="/configuration?tab=products">← Zpět na produkty</Link>}
      />

      {!productId ? (
        <p className="panel panel--danger">V adrese chybí parametr productId.</p>
      ) : (
        <LoadGate loads={[config]} loadingText="Načítám produkt…">
          {() => {
            const product = config.data.productList.find((p) => p.productId === productId);
            if (!product) return <p className="panel panel--danger">Produkt nenalezen ({productId}).</p>;

            const points = config.data.weighingPointList.filter((wp) => wp.productId === productId);

            return (
              <>
                <div className="grid-2">
                  <div className="card">
                    <ProductForm
                      key={product.productId}
                      mode="edit"
                      productId={product.productId}
                      productName={product.productName}
                      minimumStock={product.minimumStock}
                      minimumStockStatus={product.minimumStockStatus}
                    />
                  </div>

                  <div className="card">
                    <h2>Podklady pro odhad</h2>
                    <dl className="facts">
                      <dt>Hmotnost kusu</dt>
                      <dd>{formatGrams(product.unitWeight, "Nekalibrováno")}</dd>
                    </dl>

                    <h3>Vážicí místa</h3>
                    {points.length === 0 ? (
                      <p className="muted">
                        Produkt nemá přiřazená místa – zásoba neznámá.{" "}
                        <Link to="/configuration?tab=weighingPoints">Přiřadit na místo</Link>
                      </p>
                    ) : (
                      <ul className="plain-list">
                        {points.map((wp) => (
                          <li key={wp.weighingPointId}>
                            <Link
                              to={`/weighingPointDetail?weighingPointId=${encodeURIComponent(wp.weighingPointId)}`}
                            >
                              {wp.weighingPointName}
                            </Link>{" "}
                            <StatusBadge type="measurement" value={wp.measurementStatus} />
                          </li>
                        ))}
                      </ul>
                    )}

                    <p>
                      <Link to={`/stockOverview?productId=${encodeURIComponent(product.productId)}`}>
                        Zobrazit v přehledu zásob →
                      </Link>
                    </p>
                  </div>
                </div>
              </>
            );
          }}
        </LoadGate>
      )}
    </>
  );
}
