import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useFarms() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try { setFarms((await api.get('/farms')).data); } finally { setLoading(false); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { farms, loading, reload };
}
