import { Link, useSearchParams } from "react-router-dom";
import TareForm from "../components/forms/TareForm.jsx";
import { LinkButton, LoadGate, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad, measurementGetLatest } from "../api/commands.js";

// Route /weighingPointTare?weighingPointId={id} (BUC-05)

const EMPTY_DTO_IN = {};

export default function WeighingPointTareRoute() {
  const [searchParams] = useSearchParams();
  const weighingPointId = searchParams.get("weighingPointId");

  return (
    <>
      <PageHeader
        title="Nastavení táry"
        subtitle="Hmotnost prázdné krabičky na vážicím místě."
        actions={<Link to="/configuration?tab=weighingPoints">← Zpět na vážicí místa</Link>}
      />
      {weighingPointId ? (
        <TareScreen weighingPointId={weighingPointId} />
      ) : (
        <p className="panel panel--danger">V adrese chybí parametr weighingPointId.</p>
      )}
    </>
  );
}

function TareScreen({ weighingPointId }) {
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);
  const measurement = useLoad(measurementGetLatest, { weighingPointId });

  const handleConfirm = () => {
    config.reload();
    measurement.reload();
  };

  return (
    <LoadGate loads={[config, measurement]} loadingText="Načítám měření…">
      {() => {
        const point = config.data.weighingPointList.find((wp) => wp.weighingPointId === weighingPointId);
        if (!point) return <p className="panel panel--danger">Vážicí místo {weighingPointId} neexistuje.</p>;
        const m = measurement.data;
        const q = `weighingPointId=${encodeURIComponent(weighingPointId)}`;

        return (
          <>
            <div className="card">
              <TareForm
                weighingPointId={point.weighingPointId}
                weighingPointName={point.weighingPointName}
                measurementId={m.measurementId}
                measuredWeight={m.measuredWeight}
                measuredAt={m.measuredAt}
                measurementQuality={m.measurementQuality}
                isFresh={m.isFresh}
                refreshing={measurement.loading}
                onRefresh={measurement.reload}
                onConfirm={handleConfirm}
              />
              <div className="form__actions next-steps">
                <LinkButton to={`/weighingPointProduct?${q}`}>Přiřadit produkt →</LinkButton>
                {point.productId && point.tareWeight !== null && (
                  <LinkButton
                    to={`/productCalibration?productId=${encodeURIComponent(point.productId)}&${q}`}
                  >
                    Kalibrovat produkt →
                  </LinkButton>
                )}
              </div>
            </div>
          </>
        );
      }}
    </LoadGate>
  );
}
