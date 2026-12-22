import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Site } from '../types';

const REFRESH_MS = 15_000;

/** Carrega a lista de sites e atualiza sozinho a cada 15 segundos. */
export function useSites() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      setSites(await api.listSites());
      setError(null);
      setUpdatedAt(new Date());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  return { sites, loading, error, refresh, updatedAt };
}
