import { useState, useEffect, useCallback } from 'react';
import type {
  PriceRepositoryItem,
  PriceRepositoryStats,
  PriceVersionHistoryItem,
  PriceRepositoryQuery,
} from '../services/priceRepository.types';
import { priceRepositoryService } from '../services/priceRepository.service';
import type { Id } from '@/types/common';

export function usePriceRepository() {
  const [stats, setStats] = useState<PriceRepositoryStats | null>(null);
  const [items, setItems] = useState<PriceRepositoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState<PriceRepositoryQuery>({
    page: 1,
    pageSize: 10,
    year: 'all',
    area: 'all',
    star: 'all',
    contractStatus: 'all',
    search: '',
  });

  // Modal states
  const [matrixItem, setMatrixItem] = useState<PriceRepositoryItem | null>(null);
  const [versionHotel, setVersionHotel] = useState<{ hotelId: Id; hotelName: string } | null>(null);
  const [versionHistory, setVersionHistory] = useState<PriceVersionHistoryItem[]>([]);
  const [versionLoading, setVersionLoading] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await priceRepositoryService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch price repository stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch items
  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await priceRepositoryService.listRepository(query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi tải danh sách kho giá';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Open Version History
  const openVersionHistory = useCallback(async (hotelId: Id, hotelName: string) => {
    setVersionHotel({ hotelId, hotelName });
    setVersionLoading(true);
    try {
      const history = await priceRepositoryService.getVersionHistory(hotelId);
      setVersionHistory(history);
    } catch (err) {
      console.error('Failed to fetch version history:', err);
      setVersionHistory([]);
    } finally {
      setVersionLoading(false);
    }
  }, []);

  const closeVersionHistory = useCallback(() => {
    setVersionHotel(null);
    setVersionHistory([]);
  }, []);

  // Update query filter
  const updateQuery = useCallback((newParams: Partial<PriceRepositoryQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...newParams,
      page: newParams.page !== undefined ? newParams.page : 1, // Reset page on filter changes unless explicit
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setQuery({
      page: 1,
      pageSize: 10,
      year: 'all',
      area: 'all',
      star: 'all',
      contractStatus: 'all',
      search: '',
    });
  }, []);

  return {
    stats,
    statsLoading,
    items,
    total,
    loading,
    error,
    query,
    updateQuery,
    resetFilters,
    refresh: fetchItems,
    // Matrix Modal
    matrixItem,
    openMatrixModal: setMatrixItem,
    closeMatrixModal: () => setMatrixItem(null),
    // Version History Modal
    versionHotel,
    versionHistory,
    versionLoading,
    openVersionHistory,
    closeVersionHistory,
    // Export Modal
    isExportModalOpen,
    openExportModal: () => setIsExportModalOpen(true),
    closeExportModal: () => setIsExportModalOpen(false),
  };
}
