import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api, errorMessage } from "./api";

export type LoadState = "loading" | "ready" | "error";

/**
 * Loads one API resource, reloads when the screen regains focus, and exposes a
 * pull-to-refresh flag. Nothing is cached or faked: an error is shown as an error.
 */
export function useResource<T>(path: string | null, opts: { pollMs?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async (mode: "initial" | "refresh" | "silent" = "silent") => {
    if (!path) return;
    if (mode === "refresh") setRefreshing(true);
    try {
      const result = await api<T>(path);
      if (!alive.current) return;
      setData(result); setState("ready"); setError("");
    } catch (e) {
      if (!alive.current) return;
      setError(errorMessage(e)); setState(s => (s === "ready" && mode === "silent" ? "ready" : "error"));
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, [path]);

  useEffect(() => {
    alive.current = true;
    // Subscribes to a remote resource: state is only set when the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("initial");
    return () => { alive.current = false; };
  }, [load]);
  useFocusEffect(useCallback(() => { void load("silent"); }, [load]));
  useEffect(() => {
    if (!opts.pollMs) return;
    const t = setInterval(() => { void load("silent"); }, opts.pollMs);
    return () => clearInterval(t);
  }, [load, opts.pollMs]);

  return { data, setData, state, error, refreshing, refresh: () => load("refresh"), reload: () => load("silent") };
}

/** Runs one mutation with busy/error state (buttons disable themselves while it runs). */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const run = useCallback(async <R,>(key: string, fn: () => Promise<R>): Promise<R | undefined> => {
    setBusy(key); setError("");
    try { return await fn(); }
    catch (e) { setError(errorMessage(e)); return undefined; }
    finally { setBusy(null); }
  }, []);
  return { busy, error, setError, run };
}
