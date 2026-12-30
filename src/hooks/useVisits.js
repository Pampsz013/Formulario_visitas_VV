import { useCallback, useEffect, useState } from 'react';
import { visitsApi } from '../lib/storage.js';

export function useVisits(enabled = true) {
  const [visits, setVisits] = useState([]);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!enabled) return;
    try {
      setVisits(await visitsApi.list());
      setError('');
    } catch (err) {
      setError(err.message || 'Não foi possível carregar as visitas.');
    }
  }, [enabled]);
  useEffect(() => { reload(); }, [reload]);

  const save = async (visit) => {
    await visitsApi.save(visit);
    await reload();
  };
  const remove = async (id, ownerId) => {
    await visitsApi.remove(id, ownerId);
    await reload();
  };
  const hydrate = (visit) => visitsApi.hydrate(visit);
  return { visits, save, remove, hydrate, reload, error };
}
