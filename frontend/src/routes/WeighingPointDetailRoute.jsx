import { Link, useNavigate, useSearchParams } from "react-router-dom";
import WeighingPointForm from "../components/forms/WeighingPointForm.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { LinkButton, LoadGate, Loader, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad } from "../api/commands.js";
import { formatGrams } from "../utils/format.js";

// Route /weighingPointDetail?weighingPointId={id} (BUC-03)
// Bez weighingPointId zakládá nové místo, po založení přesměruje na jeho detail.

const EMPTY_DTO_IN = {};

/** Všechny zdroje měření ze všech uzlů + informace, které místo je používá. */
function buildSourceList(config) {
  const takenBy = new Map(
    config.weighingPointList.filter((wp) => wp.sourceId).map((wp) => [wp.sourceId, wp.weighingPointId])
  );
  return config.iotNodeList.flatMap((node) =>
    (node.sourceIds ?? []).map((sourceId) => ({
      sourceId,
      nodeId: node.nodeId,
      nodeName: node.nodeName,
      takenBy: takenBy.get(sourceId) ?? null
    }))
  );
}

export default function WeighingPointDetailRoute() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const weighingPointId = searchParams.get("weighingPointId");
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);

  const handleSave = (dtoOut) => {
    config.reload();
    if (!weighingPointId) {
      navigate(`/weighingPointDetail?weighingPointId=${encodeURIComponent(dtoOut.weighingPointId)}`, {
        replace: true
      });
    }
  };

  return (
    <>
      <PageHeader
        title={weighingPointId ? "Vážicí místo" : "Nové vážicí místo"}
        subtitle="Pevná pozice krabičky a její zdroj měření."
        actions={<Link to="/configuration?tab=weighingPoints">← Zpět na vážicí místa</Link>}
      />

      <LoadGate loads={[config]} loadingText="Načítám vážicí místo…">
        {() => {
          const point = weighingPointId
            ? config.data.weighingPointList.find((wp) => wp.weighingPointId === weighingPointId)
            : null;

          if (weighingPointId && !point) {
            // po založení se konfigurace teprve znovu načítá
            if (config.loading) return <Loader />;
            return <p className="panel panel--danger">Vážicí místo {weighingPointId} neexistuje.</p>;
          }

          const product = point?.productId
            ? config.data.productList.find((p) => p.productId === point.productId)
            : null;
          const q = weighingPointId ? `weighingPointId=${encodeURIComponent(weighingPointId)}` : "";

          return (
            <>
              <div className="grid-2">
                <div className="card">
                  <WeighingPointForm
                    key={weighingPointId ?? "new"}
                    weighingPointId={weighingPointId}
                    weighingPointName={point?.weighingPointName ?? ""}
                    sourceId={point?.sourceId ?? null}
                    sourceList={buildSourceList(config.data)}
                    onSave={handleSave}
                  />
                </div>

                {point && (
                  <div className="card">
                    <h2>Stav místa</h2>
                    <dl className="facts">
                      <dt>Produkt</dt>
                      <dd>{product?.productName ?? point.productId ?? "Nepřiřazen"}</dd>
                      <dt>Tára</dt>
                      <dd>{formatGrams(point.tareWeight, "Neověřena")}</dd>
                      <dt>Stav měření</dt>
                      <dd>
                        <StatusBadge type="measurement" value={point.measurementStatus} />
                      </dd>
                    </dl>
                    <div className="form__actions">
                      <LinkButton to={`/weighingPointProduct?${q}`}>Přiřadit produkt</LinkButton>
                      <LinkButton to={`/weighingPointTare?${q}`}>Nastavit táru</LinkButton>
                    </div>
                  </div>
                )}
              </div>
            </>
          );
        }}
      </LoadGate>
    </>
  );
}
