import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncState<T> = {
  data: T | null;
  error: string;
  loading: boolean;
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

/**
 * One fetch, one abort, one reload. A late response from a previous run is
 * discarded rather than allowed to overwrite newer data.
 */
export function useAsync<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
): AsyncState<T> & {
  reload: () => void;
  setData: (value: T | null | ((current: T | null) => T | null)) => void;
} {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setState((current) => ({ ...current, loading: true, error: "" }));

    loadRef.current(controller.signal)
      .then((data) => {
        if (active) setState({ data, error: "", loading: false });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setState({ data: null, error: messageOf(error), loading: false });
      });

    return () => {
      active = false;
      controller.abort();
    };
    // The caller names the dependencies; the loader identity is held in a ref
    // so an inline function does not refetch on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback((value: T | null | ((current: T | null) => T | null)) => {
    setState((current) => ({
      ...current,
      data: typeof value === "function" ? (value as (input: T | null) => T | null)(current.data) : value,
    }));
  }, []);

  return { ...state, reload, setData };
}
