import { useCallback, useEffect, useState } from 'react';
import { priceLookupService } from '../services/priceLookup.service';
import type { PriceLookupRate } from '../services/priceLookup.types';

export function usePriceLookup() {
  const [rates, setRates] = useState<PriceLookupRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setRates(await priceLookupService.listRates()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu giá.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { rates, loading, error, reload };
}
