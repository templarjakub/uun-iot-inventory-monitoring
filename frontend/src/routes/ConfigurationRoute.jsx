import { useSearchParams } from "react-router-dom";
import ConfigurationTabs, { TABS } from "../components/config/ConfigurationTabs.jsx";
import { PageHeader } from "../components/ui.jsx";

// Route /configuration?tab={tab} – rozcestník adminApp.
// Aktivní záložka se drží v URL parametru `tab`.
export default function ConfigurationRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const activeTab = TABS.some((t) => t.key === requested) ? requested : "products";

  return (
    <>
      <PageHeader title="Správa skladu a IoT" subtitle="Produkty, vážicí místa, brány a IoT uzly." />
      <ConfigurationTabs
        activeTab={activeTab}
        onTabChange={(tab) => setSearchParams({ tab }, { replace: true })}
      />
    </>
  );
}
