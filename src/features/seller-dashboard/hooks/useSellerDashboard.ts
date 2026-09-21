import { useCallback, useEffect, useState } from 'react';
import { sellerDashboardService } from '../services/sellerDashboard.service';
import type { SellerDashboardData } from '../services/sellerDashboard.types';

export function useSellerDashboard() {
  const [data, setData] = useState<SellerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setData(await sellerDashboardService.getDashboard()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được bảng điều khiển Seller.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { data, loading, error, reload };
}
