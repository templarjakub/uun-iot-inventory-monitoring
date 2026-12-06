import StatusBadge from "../StatusBadge.jsx";
import { LinkButton } from "../ui.jsx";

// Záložka Gatewaye (configuration?tab=gateways).

export default function GatewayList({ gatewayList = [] }) {
  return (
    <>
      <div className="toolbar">
        <LinkButton to="/gatewayRegister" variant="primary">
          + Registrovat gateway
        </LinkButton>
      </div>

      {gatewayList.length === 0 ? (
        <p className="panel panel--info">Zatím není registrována žádná gateway</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Gateway</th>
                <th>Autorizace</th>
                <th>Připojené uzly</th>
              </tr>
            </thead>
            <tbody>
              {gatewayList.map((gw) => (
                <tr key={gw.gatewayId}>
                  <td>
                    <div className="cell-title">{gw.gatewayName}</div>
                    <div className="muted small">{gw.gatewayId}</div>
                  </td>
                  <td>
                    <StatusBadge type="authorization" value={gw.authorizationStatus} />
                  </td>
                  <td>
                    {gw.nodeIds?.length ? (
                      gw.nodeIds.map((id) => (
                        <code key={id} className="chip">
                          {id}
                        </code>
                      ))
                    ) : (
                      <span className="muted">Žádné</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
