import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { errorText } from './api';

/** Loads on mount and when `key` changes; `refresh` keeps the current data on screen (pull to refresh). */
export function useLoad<T>(load: () => Promise<T>, key: string = '') {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fn = useRef(load);
  fn.current = load;
  const run = useRef(0);

  const go = useCallback(async () => {
    const id = ++run.current;
    try {
      const d = await fn.current();
      if (id === run.current) { setData(d); setError(null); }
    } catch (e) {
      if (id === run.current) setError(errorText(e));
    } finally {
      if (id === run.current) { setLoading(false); setRefreshing(false); }
    }
  }, []);

  const cancel = useCallback(() => { run.current++; }, []);

  useEffect(() => {
    setLoading(true);
    go();
    return cancel;
  }, [key, go, cancel]);

  const refresh = useCallback(() => { setRefreshing(true); return go(); }, [go]);
  const retry = useCallback(() => { setLoading(true); setError(null); return go(); }, [go]);
  return { data, setData, error, loading, refreshing, refresh, retry, reload: go };
}

/** Runs when the student comes back to the screen, but not the first time it opens (useLoad already loads then). */
export function useOnReturn(fn: () => void) {
  const opened = useRef(false);
  useFocusEffect(useCallback(() => {
    if (opened.current) fn();
    opened.current = true;
  }, [fn]));
}
