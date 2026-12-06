import { useCallback, useEffect, useRef, useState } from "react";
import { useProfile } from "../context/ProfileContext.jsx";

/**
 * Načtení dat (GET) při mountu a při změně závislostí.
 * Vrací { data, error, loading, reload }.
 *
 *   const { data, loading, error, reload } = useLoad(stockOverviewLoad, {});
 */
export function useLoad(commandFn, dtoIn = {}) {
  const { profile } = useProfile();
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [reloadKey, setReloadKey] = useState(0);
  const dtoKey = JSON.stringify(dtoIn);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));

    commandFn(JSON.parse(dtoKey), { profile, signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setState({ data: null, error, loading: false });
      });

    return () => controller.abort();
  }, [commandFn, dtoKey, profile, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { ...state, reload };
}

/**
 * Zápisový command (POST) volaný z formuláře.
 * Vrací { submit, pending, error, result, reset }.
 * `submit(dtoIn)` vrátí dtoOut, nebo null při chybě (chyba je ve `error`).
 */
export function useSubmit(commandFn) {
  const { profile } = useProfile();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(
    async (dtoIn) => {
      setPending(true);
      setError(null);
      try {
        const dtoOut = await commandFn(dtoIn, { profile });
        if (mounted.current) setResult(dtoOut);
        return dtoOut;
      } catch (err) {
        if (mounted.current) setError(err);
        return null;
      } finally {
        if (mounted.current) setPending(false);
      }
    },
    [commandFn, profile]
  );

  const reset = useCallback(() => {
    setError(null);
    setResult(null);
  }, []);

  return { submit, pending, error, result, reset };
}
