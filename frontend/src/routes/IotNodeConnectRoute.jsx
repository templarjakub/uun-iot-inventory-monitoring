import { Link } from "react-router-dom";
import IotNodeConnectForm from "../components/forms/IotNodeConnectForm.jsx";
import { LoadGate, PageHeader } from "../components/ui.jsx";
import { useLoad } from "../api/useCommand.js";
import { configurationLoad } from "../api/commands.js";

// Route /iotNodeConnect (BUC-08)

const EMPTY_DTO_IN = {};

export default function IotNodeConnectRoute() {
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);

  return (
    <>
      <PageHeader
        title="Připojení IoT uzlu"
        subtitle="Zapojení uzlu k ověřené gatewayi a evidence jeho zdrojů měření."
        actions={<Link to="/configuration?tab=iotNodes">← Zpět na IoT uzly</Link>}
      />

      <LoadGate loads={[config]} loadingText="Načítám gatewaye…">
        {() => {
          const verified = config.data.gatewayList.filter((gw) => gw.authorizationStatus === "verified");
          if (verified.length === 0) {
            return (
              <div className="panel panel--warning">
                <p>Neexistuje žádná registrovaná a ověřená gateway.</p>
                <Link to="/gatewayRegister">Registrovat gateway →</Link>
              </div>
            );
          }
          return (
            <>
              <div className="card">
                <IotNodeConnectForm gatewayList={verified} onConnect={config.reload} />
              </div>
            </>
          );
        }}
      </LoadGate>
    </>
  );
}
