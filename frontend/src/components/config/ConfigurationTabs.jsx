import { useLoad } from "../../api/useCommand.js";
import { configurationLoad } from "../../api/commands.js";
import { LoadGate } from "../ui.jsx";
import ProductList from "./ProductList.jsx";
import WeighingPointList from "./WeighingPointList.jsx";
import GatewayList from "./GatewayList.jsx";
import IotNodeList from "./IotNodeList.jsx";

// Přepínač záložek route configuration. Zavolá configuration/load
// a zobrazí jen komponentu odpovídající activeTab.

export const TABS = [
  { key: "products", label: "Produkty" },
  { key: "weighingPoints", label: "Vážicí místa" },
  { key: "gateways", label: "Gatewaye" },
  { key: "iotNodes", label: "IoT uzly" }
];

const EMPTY_DTO_IN = {};

export default function ConfigurationTabs({ activeTab = "products", onTabChange }) {
  const config = useLoad(configurationLoad, EMPTY_DTO_IN);

  return (
    <>
      <div className="tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={tab.key === activeTab}
            className={`tabs__tab ${tab.key === activeTab ? "is-active" : ""}`}
            onClick={() => onTabChange?.(tab.key)}
          >
            {tab.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn--ghost btn--small tabs__refresh"
          onClick={config.reload}
          disabled={config.loading}
        >
          {config.loading ? "Obnovuji…" : "↻ Obnovit"}
        </button>
      </div>

      <LoadGate loads={[config]} loadingText="Načítám konfiguraci…">
        {() => {
          const d = config.data;
          return (
            <div role="tabpanel">
              {activeTab === "products" && (
                <ProductList productList={d.productList} weighingPointList={d.weighingPointList} />
              )}
              {activeTab === "weighingPoints" && (
                <WeighingPointList weighingPointList={d.weighingPointList} productList={d.productList} />
              )}
              {activeTab === "gateways" && <GatewayList gatewayList={d.gatewayList} />}
              {activeTab === "iotNodes" && <IotNodeList nodeList={d.iotNodeList} />}
            </div>
          );
        }}
      </LoadGate>
    </>
  );
}
