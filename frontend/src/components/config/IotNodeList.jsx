import StatusBadge from "../StatusBadge.jsx";
import { LinkButton } from "../ui.jsx";

// Záložka IoT uzly (configuration?tab=iotNodes).

export default function IotNodeList({ nodeList = [] }) {
  return (
    <>
      <div className="toolbar">
        <LinkButton to="/iotNodeConnect" variant="primary">
          + Připojit IoT uzel
        </LinkButton>
      </div>

      {nodeList.length === 0 ? (
        <p className="panel panel--info">Zatím není připojen žádný IoT uzel</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>IoT uzel</th>
                <th>Gateway</th>
                <th>Zdroje měření</th>
                <th>Stav měření</th>
              </tr>
            </thead>
            <tbody>
              {nodeList.map((node) => (
                <tr key={node.nodeId}>
                  <td>
                    <div className="cell-title">{node.nodeName}</div>
                    <div className="muted small">{node.nodeId}</div>
                  </td>
                  <td>
                    <code>{node.gatewayId}</code>
                  </td>
                  <td>
                    {(node.sourceIds ?? []).map((id) => (
                      <code key={id} className="chip">
                        {id}
                      </code>
                    ))}
                  </td>
                  <td>
                    <StatusBadge type="nodeMeasurement" value={node.measurementStatus} />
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
