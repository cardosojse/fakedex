import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { Pokemon } from '../types';

export function useCatalog() {
  const [items, setItems] = useState<Pokemon[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const controller = useRef<AbortController | null>(null);
  const reload = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setStatus('loading');
    try {
      const result = await api.listAll(request.signal);
      if (request.signal.aborted) return;
      setItems(result);
      setStatus('ready');
    } catch {
      if (request.signal.aborted) return;
      setItems([]);
      setStatus('error');
    }
  }, []);
  useEffect(() => { void reload(); return () => controller.current?.abort(); }, [reload]);
  return { items, status, reload };
}
