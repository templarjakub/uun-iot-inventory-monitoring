import { Link } from "react-router-dom";
import GatewayRegisterForm from "../components/forms/GatewayRegisterForm.jsx";
import { PageHeader } from "../components/ui.jsx";

// Route /gatewayRegister (BUC-07)
export default function GatewayRegisterRoute() {
  return (
    <>
      <PageHeader
        title="Registrace gatewaye"
        subtitle="Registrace komunikační brány a ověření její identity a oprávnění."
        actions={<Link to="/configuration?tab=gateways">← Zpět na gatewaye</Link>}
      />
      <div className="card">
        <GatewayRegisterForm />
      </div>
    </>
  );
}
