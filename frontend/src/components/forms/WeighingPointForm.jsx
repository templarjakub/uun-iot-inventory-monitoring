import { useState } from "react";
import { ErrorPanel, WarningList } from "../ui.jsx";
import { useSubmit } from "../../api/useCommand.js";
import { weighingPointSave } from "../../api/commands.js";
import { getWarnings } from "../../api/client.js";

// Formulář vážicího místa (BUC-03) → weighingPoint/save.
// sourceList: [{ sourceId, nodeId, nodeName, takenBy }] – takenBy = jiné místo, které zdroj používá.

const NAME_MAX = 200;

export default function WeighingPointForm({
  weighingPointId = null,
  weighingPointName: initialName = "",
  sourceId: initialSource = null,
  sourceList = [],
  onSave
}) {
  const isNew = weighingPointId === null;
  const [name, setName] = useState(initialName);
  const [sourceId, setSourceId] = useState(initialSource ?? "");
  const [savedSourceId, setSavedSourceId] = useState(initialSource);
  const { submit, pending, error, result } = useSubmit(weighingPointSave);

  const trimmedName = name.trim();
  const canSave = trimmedName.length >= 1 && trimmedName.length <= NAME_MAX && sourceId !== "" && !pending;
  const sourceChanged = !isNew && sourceId !== "" && sourceId !== savedSourceId;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave) return;
    const dtoIn = { weighingPointName: trimmedName, sourceId };
    if (!isNew) dtoIn.weighingPointId = weighingPointId;

    const dtoOut = await submit(dtoIn);
    if (!dtoOut) return;
    setSavedSourceId(dtoOut.sourceId);
    onSave?.(dtoOut);
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {!isNew && (
        <div className="info-panel">
          <span className="info-panel__label">Identifikátor vážicího místa</span>
          <span className="info-panel__value">{weighingPointId}</span>
        </div>
      )}

      <label className="field">
        <span className="field__label">Název pozice *</span>
        <input
          type="text"
          value={name}
          maxLength={NAME_MAX}
          placeholder="např. Regál A, pozice 3"
          onChange={(e) => setName(e.target.value)}
          autoFocus={isNew}
        />
      </label>

      <label className="field">
        <span className="field__label">Zdroj měření *</span>
        <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
          <option value="">— vyberte zdroj —</option>
          {sourceList.map((s) => {
            const takenByOther = s.takenBy && s.takenBy !== weighingPointId;
            return (
              <option key={s.sourceId} value={s.sourceId} disabled={takenByOther}>
                {s.sourceId} – {s.nodeName}
                {takenByOther ? ` (obsazeno: ${s.takenBy})` : ""}
              </option>
            );
          })}
        </select>
        {sourceList.length === 0 && (
          <span className="field__hint">Není evidovaný žádný zdroj – nejdřív připojte IoT uzel.</span>
        )}
      </label>

      {sourceChanged && (
        <p className="panel panel--warning">Po změně zdroje se stará měření nepoužijí.</p>
      )}

      <ErrorPanel error={error} title="Vážicí místo se nepodařilo uložit" />
      <WarningList warnings={getWarnings(result)} />
      {result && !error && !isNew && <p className="panel panel--success">Uloženo.</p>}

      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canSave}>
          {pending ? "Ukládám…" : isNew ? "Založit vážicí místo" : "Uložit změny"}
        </button>
      </div>
    </form>
  );
}
