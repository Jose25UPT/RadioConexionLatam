import { useEffect, useState } from 'react';
import { fetchJson } from './api';
import type { Noticia } from '../types/Noticia';

/** Trae noticias de la API con un estado simple de carga. */
export function useNoticias(params: string, limit = 12) {
  const [data, setData] = useState<Noticia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    (async () => {
      try {
        const res = await fetchJson<Noticia[]>(`/api/noticias/?${params}&limite=${limit}`);
        if (alive) setData(Array.isArray(res) ? res : []);
      } catch {
        if (alive) {
          setData([]);
          setError(true);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [params, limit]);

  return { data, loading, error };
}
