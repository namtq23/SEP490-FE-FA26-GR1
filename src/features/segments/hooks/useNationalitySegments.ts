import { useState, useEffect, useCallback } from 'react';
import type {
  NationalitySegment,
  SegmentStats,
  SegmentQuery,
  CreateSegmentInput,
  UpdateSegmentInput,
  LinkedServiceItem,
  Country,
} from '../services/segment.types';
import { nationalitySegmentService } from '../services/segment.service';
import type { Id } from '@/types/common';

export function useNationalitySegments() {
  const [stats, setStats] = useState<SegmentStats | null>(null);
  const [items, setItems] = useState<NationalitySegment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allCountries, setAllCountries] = useState<Country[]>([]);

  // Query filter state
  const [query, setQuery] = useState<SegmentQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    region: 'all',
    isActive: 'all',
  });

  // Modal states
  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    segment?: NationalitySegment;
  }>({
    isOpen: false,
    mode: 'create',
  });

  const [countriesModal, setCountriesModal] = useState<{
    isOpen: boolean;
    segment?: NationalitySegment;
  }>({
    isOpen: false,
  });

  const [usageModal, setUsageModal] = useState<{
    isOpen: boolean;
    segment?: NationalitySegment;
    services: LinkedServiceItem[];
    loading: boolean;
  }>({
    isOpen: false,
    services: [],
    loading: false,
  });

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await nationalitySegmentService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch segment stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch list
  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await nationalitySegmentService.listSegments(query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi tải danh sách phân khúc';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [query]);

  // Fetch available countries
  const fetchAllCountries = useCallback(async () => {
    try {
      const countries = await nationalitySegmentService.getAllAvailableCountries();
      setAllCountries(countries);
    } catch (err) {
      console.error('Failed to fetch available countries:', err);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchAllCountries();
  }, [fetchStats, fetchAllCountries]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Filter actions
  const updateQuery = useCallback((params: Partial<SegmentQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...params,
      page: params.page !== undefined ? params.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setQuery({
      page: 1,
      pageSize: 10,
      search: '',
      region: 'all',
      isActive: 'all',
    });
  }, []);

  // Modals actions
  const openCreateModal = useCallback(() => {
    setFormModal({ isOpen: true, mode: 'create' });
  }, []);

  const openEditModal = useCallback((segment: NationalitySegment) => {
    setFormModal({ isOpen: true, mode: 'edit', segment });
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModal({ isOpen: false, mode: 'create' });
  }, []);

  const openCountriesModal = useCallback((segment: NationalitySegment) => {
    setCountriesModal({ isOpen: true, segment });
  }, []);

  const closeCountriesModal = useCallback(() => {
    setCountriesModal({ isOpen: false });
  }, []);

  const openUsageModal = useCallback(async (segment: NationalitySegment) => {
    setUsageModal({ isOpen: true, segment, services: [], loading: true });
    try {
      const services = await nationalitySegmentService.getLinkedServices(segment.id);
      setUsageModal({ isOpen: true, segment, services, loading: false });
    } catch (err) {
      console.error('Failed to load linked services:', err);
      setUsageModal({ isOpen: true, segment, services: [], loading: false });
    }
  }, []);

  const closeUsageModal = useCallback(() => {
    setUsageModal({ isOpen: false, services: [], loading: false });
  }, []);

  // Mutations
  const handleSaveSegment = useCallback(
    async (input: CreateSegmentInput | UpdateSegmentInput) => {
      if ('id' in input && input.id) {
        await nationalitySegmentService.updateSegment(input as UpdateSegmentInput);
      } else {
        await nationalitySegmentService.createSegment(input as CreateSegmentInput);
      }
      closeFormModal();
      fetchList();
      fetchStats();
    },
    [closeFormModal, fetchList, fetchStats]
  );

  const handleToggleStatus = useCallback(
    async (id: Id) => {
      await nationalitySegmentService.toggleSegmentStatus(id);
      fetchList();
      fetchStats();
    },
    [fetchList, fetchStats]
  );

  const handleDeleteSegment = useCallback(
    async (id: Id) => {
      await nationalitySegmentService.deleteSegment(id);
      fetchList();
      fetchStats();
    },
    [fetchList, fetchStats]
  );

  const handleAssignCountries = useCallback(
    async (segmentId: Id, countries: Country[]) => {
      await nationalitySegmentService.assignCountries(segmentId, countries);
      closeCountriesModal();
      fetchList();
      fetchStats();
    },
    [closeCountriesModal, fetchList, fetchStats]
  );

  return {
    stats,
    statsLoading,
    items,
    total,
    loading,
    error,
    query,
    allCountries,
    updateQuery,
    resetFilters,
    refresh: fetchList,
    // Modals
    formModal,
    openCreateModal,
    openEditModal,
    closeFormModal,
    countriesModal,
    openCountriesModal,
    closeCountriesModal,
    usageModal,
    openUsageModal,
    closeUsageModal,
    // Mutation Handlers
    handleSaveSegment,
    handleToggleStatus,
    handleDeleteSegment,
    handleAssignCountries,
  };
}
