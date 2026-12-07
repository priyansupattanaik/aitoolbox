import { useCallback, useEffect, useRef, useState } from "react";
import { loadCatalogFromSpreadsheet } from "../services/catalogService.js";

/** Minimum gap between background refreshes triggered by focus or visibility. */
export const FOCUS_REFRESH_MS = 30 * 1000;
/** Background refresh while the tab stays visible. */
export const POLL_REFRESH_MS = 2 * 60 * 1000;

/**
 * Loads the catalog from the Google Sheet (through /api/catalog) and keeps it fresh.
 * The sheet is the only data source: there is no bundled fallback, so a failed
 * first load surfaces an error with retry.
 *
 * After the first load, refreshes are silent: the current catalog stays on screen,
 * and it is only replaced when the server reports a different version, so filters,
 * search and pagination are not disturbed. A refresh runs when the tab regains
 * focus or becomes visible (at most every 30s), every 2 minutes while visible,
 * and on demand through `refreshCatalog`.
 */
export function useCatalog() {
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [syncedAt, setSyncedAt] = useState(null);
  const mountedRef = useRef(true);
  const versionRef = useRef(null);
  const lastFetchRef = useRef(0);
  const inflightRef = useRef(null);
  const hasCatalogRef = useRef(false);

  const fetchCatalog = useCallback(async ({ silent = false } = {}) => {
    if (inflightRef.current) return inflightRef.current;
    const run = (async () => {
      if (!mountedRef.current) return;
      if (silent) setRefreshing(true);
      else {
        setLoading(true);
        setError(null);
      }
      lastFetchRef.current = Date.now();
      try {
        const liveData = await loadCatalogFromSpreadsheet();
        if (!mountedRef.current) return;
        if (liveData && liveData.groups && liveData.groups.length > 0) {
          setSyncedAt(new Date());
          setError(null);
          if (liveData.version !== versionRef.current) {
            versionRef.current = liveData.version;
            hasCatalogRef.current = true;
            setCatalog(liveData);
          }
        } else if (!hasCatalogRef.current) {
          setCatalog(null);
          setError("Could not load the catalog.");
        }
      } catch (err) {
        if (!mountedRef.current) return;
        if (!hasCatalogRef.current) {
          setCatalog(null);
          setError(err instanceof Error ? err.message : "Could not load the catalog.");
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    inflightRef.current = run;
    try {
      await run;
    } finally {
      inflightRef.current = null;
    }
    return undefined;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchCatalog();

    const maybeRefresh = () => {
      if (document.visibilityState !== "visible") return;
      if (!hasCatalogRef.current) return;
      if (Date.now() - lastFetchRef.current < FOCUS_REFRESH_MS) return;
      fetchCatalog({ silent: true });
    };
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible" && hasCatalogRef.current) fetchCatalog({ silent: true });
    }, POLL_REFRESH_MS);

    window.addEventListener("focus", maybeRefresh);
    document.addEventListener("visibilitychange", maybeRefresh);
    return () => {
      mountedRef.current = false;
      window.clearInterval(poll);
      window.removeEventListener("focus", maybeRefresh);
      document.removeEventListener("visibilitychange", maybeRefresh);
    };
  }, [fetchCatalog]);

  const reloadCatalog = useCallback(() => fetchCatalog(), [fetchCatalog]);
  const refreshCatalog = useCallback(() => fetchCatalog({ silent: true }), [fetchCatalog]);

  return {
    catalog,
    loading,
    refreshing,
    error,
    syncedAt,
    reloadCatalog,
    refreshCatalog,
  };
}
