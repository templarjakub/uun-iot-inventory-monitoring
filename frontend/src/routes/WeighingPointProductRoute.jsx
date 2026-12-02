import { Link, useSearchParams } from "react-router-dom";
import AssignProductForm from "../components/forms/AssignProductForm.jsx";
import { LoadGate, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad } from "../api/commands.js";

// Route /weighingPointProduct?weighingPointId={id} (BUC-04)

const EMPTY_DTO_IN = {};

export default function WeighingPointProductRoute() {
  const [searchParams] = useSearchParams();
  const weighingPointId = searchParams.get("weighingPointId");
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);

  return (
    <>
      <PageHeader
        title="Přiřazení produktu"
        subtitle="Který produkt je v krabičce na tomto vážicím místě."
        actions={<Link to="/configuration?tab=weighingPoints">← Zpět na vážicí místa</Link>}
      />

      {!weighingPointId ? (
        <p className="panel panel--danger">V adrese chybí parametr weighingPointId.</p>
      ) : (
        <LoadGate loads={[config]} loadingText="Načítám vážicí místo…">
          {() => {
            const point = config.data.weighingPointList.find((wp) => wp.weighingPointId === weighingPointId);
            if (!point) return <p className="panel panel--danger">Vážicí místo {weighingPointId} neexistuje.</p>;

            return (
              <>
                <div className="card">
                  <AssignProductForm
                    key={point.weighingPointId}
                    weighingPointId={point.weighingPointId}
                    weighingPointName={point.weighingPointName}
                    productId={point.productId}
                    productList={config.data.productList}
                    tareWeight={point.tareWeight}
                    measurementStatus={point.measurementStatus}
                    onAssign={config.reload}
                  />
                </div>
              </>
            );
          }}
        </LoadGate>
      )}
    </>
  );
}
