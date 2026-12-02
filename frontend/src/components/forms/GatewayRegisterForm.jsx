import { useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../StatusBadge.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { gatewayRegister } from "../../api/commands.js";
import { getWarnings } from "../../api/client.js";

// Registrace komunikační brány (BUC-07).

const NAME_MAX = 200;

export default function GatewayRegisterForm({ onRegister }) {
  const [gatewayId, setGatewayId] = useState("");
  const [gatewayName, setGatewayName] = useState("");
  const { submit, pending, error, result, reset } = useSubmit(gatewayRegister);

  const id = gatewayId.trim();
  const name = gatewayName.trim();
  const canSubmit = id.length > 0 && name.length > 0 && name.length <= NAME_MAX && !pending;

  // authorizationStatus je null, dokud registrace nebyla odeslána
  const authorizationStatus = result?.authorizationStatus ?? null;
  const alreadyRegistered = error?.code === "gatewayAlreadyRegistered";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const dtoOut = await submit({ gatewayId: id, gatewayName: name });
    if (dtoOut) onRegister?.(dtoOut);
  };

  // po úpravě vstupu schováme výsledek předchozího pokusu
  const onEdit = (setter) => (e) => {
    setter(e.target.value);
    if (result || error) reset();
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span className="field__label">Identita gatewaye *</span>
        <input
          type="text"
          value={gatewayId}
          placeholder="např. BR-002"
          onChange={onEdit(setGatewayId)}
          autoFocus
        />
      </label>

      <label className="field">
        <span className="field__label">Název gatewaye *</span>
        <input
          type="text"
          value={gatewayName}
          maxLength={NAME_MAX}
          placeholder="např. Brána skladu dílny 2"
          onChange={onEdit(setGatewayName)}
        />
      </label>

      {alreadyRegistered ? (
        <div className="panel panel--warning" role="alert">
          <strong>Gateway {id} už je registrovaná.</strong>
          <p>
            <Link to="/configuration?tab=gateways">Zobrazit existující registraci</Link>
          </p>
        </div>
      ) : (
        <ErrorPanel error={error} title="Gateway se nepodařilo zaregistrovat" />
      )}

      {authorizationStatus !== null && (
        <div className="panel panel--success">
          <div className="section__title-row">
            <strong>
              Gateway {result.gatewayId} – {result.gatewayName}
            </strong>
            <StatusBadge type="authorization" value={authorizationStatus} />
          </div>
          {authorizationStatus === "verified" && (
            <p>
              Identita a oprávnění brány jsou ověřené. Můžete{" "}
              <Link to="/iotNodeConnect">připojit IoT uzel</Link>.
            </p>
          )}
        </div>
      )}

      <WarningList warnings={getWarnings(result)} />

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
          {pending ? "Ověřuji…" : "Registrovat gateway"}
        </button>
      </div>
    </form>
  );
}
