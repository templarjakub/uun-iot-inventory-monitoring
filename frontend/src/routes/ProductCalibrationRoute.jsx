import { Link, useSearchParams } from "react-router-dom";
import CalibrationForm from "../components/forms/CalibrationForm.jsx";
import { LoadGate, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad, measurementGetLatest } from "../api/commands.js";

// Route /productCalibration?productId={productId}&weighingPointId={weighingPointId} (BUC-06)

const EMPTY_DTO_IN = {};

export default function ProductCalibrationRoute() {
  const [searchParams] = useSearchParams();
  const productId = searchParams.get("productId");
  const weighingPointId = searchParams.get("weighingPointId");

  return (
    <>
      <PageHeader
        title="Kalibrace produktu"
        subtitle="Průměrná hmotnost jednoho kusu ze známého počtu kusů."
        actions={<Link to="/configuration?tab=products">← Zpět na produkty</Link>}
      />
      {productId && weighingPointId ? (
        <CalibrationScreen productId={productId} weighingPointId={weighingPointId} />
      ) : (
        <p className="panel panel--danger">V adrese chybí parametr productId nebo weighingPointId.</p>
      )}
    </>
  );
}

function CalibrationScreen({ productId, weighingPointId }) {
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);
  const measurement = useLoad(measurementGetLatest, { weighingPointId });
  const q = `weighingPointId=${encodeURIComponent(weighingPointId)}`;

  return (
    <LoadGate loads={[config, measurement]} loadingText="Načítám podklady pro kalibraci…">
      {() => {
        const point = config.data.weighingPointList.find((wp) => wp.weighingPointId === weighingPointId);
        const product = config.data.productList.find((p) => p.productId === productId);

        if (!point) return <p className="panel panel--danger">Vážicí místo {weighingPointId} neexistuje.</p>;
        if (!product) return <p className="panel panel--danger">Produkt nenalezen ({productId}).</p>;

        if (point.tareWeight === null) {
          return (
            <div className="panel panel--warning">
              <p>Místo {point.weighingPointName} nemá ověřenou táru.</p>
              <Link to={`/weighingPointTare?${q}`}>Nastavit táru →</Link>
            </div>
          );
        }
        if (point.productId !== productId) {
          return (
            <div className="panel panel--warning">
              <p>
                Na místě {point.weighingPointName} není přiřazen produkt {product.productName}.
              </p>
              <Link to={`/weighingPointProduct?${q}`}>Přiřadit produkt →</Link>
            </div>
          );
        }

        const m = measurement.data;
        return (
          <>
            <div className="card">
              <CalibrationForm
                weighingPointId={point.weighingPointId}
                productName={product.productName}
                weighingPointName={point.weighingPointName}
                tareWeight={point.tareWeight}
                configurationValidFrom={point.configurationValidFrom}
                measuredWeight={m.measuredWeight}
                measuredAt={m.measuredAt}
                measurementQuality={m.measurementQuality}
                isFresh={m.isFresh}
                refreshing={measurement.loading}
                onRefresh={measurement.reload}
                onCalibrate={config.reload}
              />
            </div>
          </>
        );
      }}
    </LoadGate>
  );
}
