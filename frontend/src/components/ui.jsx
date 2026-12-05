import { Link } from "react-router-dom";

// Drobné sdílené UI prvky: loader, chybový panel, varování, odkaz-tlačítko.

/** Odkaz vypadající jako tlačítko; s `disabled` se vykreslí neaktivní (bez navigace). */
export function LinkButton({ to, disabled = false, title, variant = "", children }) {
  const className = `btn btn--small ${variant ? `btn--${variant}` : ""}`.trim();
  if (disabled) {
    return (
      <span className={`${className} is-disabled`} aria-disabled="true" title={title}>
        {children}
      </span>
    );
  }
  return (
    <Link className={className} to={to} title={title}>
      {children}
    </Link>
  );
}

/** Spojí výsledek více useLoad do jednoho stavu (loader / chyba). */
export function LoadGate({ loads, children, loadingText }) {
  const failed = loads.find((l) => l.error);
  if (failed) return <ErrorPanel error={failed.error} onRetry={failed.reload} title="Data se nepodařilo načíst" />;
  if (loads.some((l) => l.loading && !l.data)) return <Loader text={loadingText} />;
  return children();
}

export function Loader({ text = "Načítám…" }) {
  return (
    <div className="loader" role="status">
      <span className="loader__spinner" aria-hidden="true" />
      {text}
    </div>
  );
}

/** Chybový panel s volitelným tlačítkem „Zkusit znovu“. */
export function ErrorPanel({ error, onRetry, title = "Něco se nepovedlo" }) {
  if (!error) return null;
  return (
    <div className="panel panel--danger" role="alert">
      <strong>{title}</strong>
      <p>{error.message}</p>
      {error.code && error.code !== "unexpectedError" && (
        <p className="muted small">Kód: {error.code}</p>
      )}
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Zkusit znovu
        </button>
      )}
    </div>
  );
}

/** Seznam varování z uuAppErrorMap (výsledek getWarnings). */
export function WarningList({ warnings, messages = {} }) {
  if (!warnings || warnings.length === 0) return null;
  return (
    <div className="panel panel--warning">
      <strong>Upozornění</strong>
      <ul>
        {warnings.map((w) => (
          <li key={w.fullCode}>{messages[w.code] ?? w.message}</li>
        ))}
      </ul>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}
