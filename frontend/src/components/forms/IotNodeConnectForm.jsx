import { useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../StatusBadge.jsx";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { iotNodeConnect } from "../../api/commands.js";
import { getWarnings, hasWarning } from "../../api/client.js";

// Připojení IoT uzlu k ověřené gatewayi a evidence jeho zdrojů měření (BUC-08).

const NAME_MAX = 200;

/** Vrátí množinu hodnot, které se v (neprázdných) zdrojích opakují. */
export function findDuplicates(values) {
  const seen = new Set();
  const dup = new Set();
  for (const v of values) {
    if (!v) continue;
    if (seen.has(v)) dup.add(v);
    seen.add(v);
  }
  return dup;
}

export default function IotNodeConnectForm({ gatewayList = [], onConnect }) {
  const [nodeId, setNodeId] = useState("");
  const [nodeName, setNodeName] = useState("");
  const [gatewayId, setGatewayId] = useState(gatewayList.length === 1 ? gatewayList[0].gatewayId : "");
  const [sources, setSources] = useState([""]);
  const { submit, pending, error, result, reset } = useSubmit(iotNodeConnect);

  const trimmedSources = sources.map((s) => s.trim());
  const nonEmptySources = trimmedSources.filter(Boolean);
  const duplicates = findDuplicates(trimmedSources);
  const id = nodeId.trim();
  const name = nodeName.trim();

  const canConnect =
    id !== "" &&
    name.length >= 1 &&
    name.length <= NAME_MAX &&
    gatewayId !== "" &&
    nonEmptySources.length >= 1 &&
    duplicates.size === 0 &&
    !pending;

  // measurementStatus je null, dokud zapojení nebylo odesláno
  const measurementStatus = result?.measurementStatus ?? null;
  const testMissing = measurementStatus === "unverified" || hasWarning(result, "testMeasurementNotReceived");

  const clearResult = () => {
    if (result || error) reset();
  };

  const updateSource = (index, value) => {
    setSources((list) => list.map((s, i) => (i === index ? value : s)));
    clearResult();
  };

  const addSource = () => {
    // návrh dalšího kanálu podle konvence <nodeId>/V<n>
    setSources((list) => [...list, id ? `${id}/V${list.length + 1}` : ""]);
  };

  const removeSource = (index) => {
    setSources((list) => (list.length === 1 ? [""] : list.filter((_, i) => i !== index)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canConnect) return;
    const dtoOut = await submit({ nodeId: id, nodeName: name, gatewayId, sourceIds: nonEmptySources });
    if (dtoOut) onConnect?.(dtoOut);
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span className="field__label">Identifikátor uzlu *</span>
        <input
          type="text"
          value={nodeId}
          placeholder="např. UZ-002"
          onChange={(e) => {
            setNodeId(e.target.value);
            clearResult();
          }}
          autoFocus
        />
      </label>

      <label className="field">
        <span className="field__label">Název uzlu *</span>
        <input
          type="text"
          value={nodeName}
          maxLength={NAME_MAX}
          placeholder="např. Vážicí uzel regálu B"
          onChange={(e) => {
            setNodeName(e.target.value);
            clearResult();
          }}
        />
      </label>

      <label className="field">
        <span className="field__label">Gateway *</span>
        <select value={gatewayId} onChange={(e) => setGatewayId(e.target.value)}>
          <option value="">— vyberte ověřenou gateway —</option>
          {gatewayList.map((gw) => (
            <option key={gw.gatewayId} value={gw.gatewayId}>
              {gw.gatewayName} ({gw.gatewayId})
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend className="field__label">Zdroje měření * (aspoň jeden)</legend>
        {sources.map((value, index) => {
          const isDup = duplicates.has(value.trim());
          return (
            <div className="source-row" key={index}>
              <input
                type="text"
                value={value}
                placeholder={id ? `${id}/V${index + 1}` : "např. UZ-002/V1"}
                onChange={(e) => updateSource(index, e.target.value)}
                aria-invalid={isDup}
              />
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => removeSource(index)}
                aria-label="Odebrat zdroj"
              >
                ✕
              </button>
            </div>
          );
        })}
        {duplicates.size > 0 && (
          <span className="field__error">Zdroje se nesmí opakovat: {[...duplicates].join(", ")}</span>
        )}
        <div>
          <button type="button" className="btn btn--small" onClick={addSource}>
            + Přidat zdroj
          </button>
        </div>
      </fieldset>

      <ErrorPanel error={error} title="Uzel se nepodařilo připojit" />

      {measurementStatus !== null && (
        <div className={`panel ${testMissing ? "panel--warning" : "panel--success"}`}>
          <div className="section__title-row">
            <strong>
              Uzel {result.nodeId} připojen ke gatewayi {result.gatewayId}
            </strong>
            <StatusBadge type="nodeMeasurement" value={measurementStatus} />
          </div>
          {testMissing && <p>Zdroj nedostupný – chybějící údaj neznamená nulu.</p>}
          <p>
            <Link to="/weighingPointDetail">Založit vážicí místo pro nový zdroj →</Link>
          </p>
        </div>
      )}
      <WarningList warnings={getWarnings(result).filter((w) => w.code !== "testMeasurementNotReceived")} />

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canConnect}>
          {pending ? "Ukládám…" : "Připojit uzel"}
        </button>
      </div>
    </form>
  );
}
