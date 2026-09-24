import { useState, useEffect, useCallback } from 'react';
import type { Id } from '@/types/common';
import type {
  Season,
  SeasonSummaryStats,
  SeasonFilterQuery,
  SeasonHotelCoverage,
  CreateSeasonInput,
  UpdateSeasonInput,
  DuplicateSeasonInput,
} from '../services/season.types';
import { seasonService } from '../services/season.service';

export interface FormModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  season: Season | null;
}

export interface DetailModalState {
  isOpen: boolean;
  season: Season | null;
  coverage: SeasonHotelCoverage | null;
  loading: boolean;
}

export interface DuplicateModalState {
  isOpen: boolean;
  season: Season | null;
}

export interface DeleteModalState {
  isOpen: boolean;
  season: Season | null;
}

const DEFAULT_QUERY: SeasonFilterQuery = {
  page: 1,
  pageSize: 10,
  search: '',
  type: 'all',
  year: 'all',
  status: 'all',
};

export function useSeasons() {
  const [items, setItems] = useState<Season[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<SeasonSummaryStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [query, setQuery] = useState<SeasonFilterQuery>(DEFAULT_QUERY);

  // Modals state
  const [formModal, setFormModal] = useState<FormModalState>({
    isOpen: false,
    mode: 'create',
    season: null,
  });

  const [detailModal, setDetailModal] = useState<DetailModalState>({
    isOpen: false,
    season: null,
    coverage: null,
    loading: false,
  });

  const [duplicateModal, setDuplicateModal] = useState<DuplicateModalState>({
    isOpen: false,
    season: null,
  });

  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({
    isOpen: false,
    season: null,
  });

  // Action loading states
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch list
  const fetchSeasons = useCallback(async (currentQuery: SeasonFilterQuery) => {
    setLoading(true);
    setError(null);
    try {
      const res = await seasonService.getSeasons(currentQuery);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi tải danh sách mùa du lịch.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await seasonService.getSeasonStats();
      setStats(res);
    } catch (err) {
      console.error('Lỗi tải thống kê mùa:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Initial and query change effect
  useEffect(() => {
    void fetchSeasons(query);
  }, [fetchSeasons, query]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const updateQuery = (updates: Partial<SeasonFilterQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...updates,
      // reset to page 1 on filter changes unless explicit page update
      page: updates.page !== undefined ? updates.page : 1,
    }));
  };

  const resetFilters = () => {
    setQuery(DEFAULT_QUERY);
  };

  const refresh = () => {
    void fetchSeasons(query);
    void fetchStats();
  };

  // Form modal handlers
  const openCreateModal = () => {
    setFormModal({
      isOpen: true,
      mode: 'create',
      season: null,
    });
  };

  const openEditModal = (season: Season) => {
    setFormModal({
      isOpen: true,
      mode: 'edit',
      season,
    });
  };

  const closeFormModal = () => {
    setFormModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSaveSeason = async (input: CreateSeasonInput | UpdateSeasonInput) => {
    setActionLoading(true);
    try {
      if (formModal.mode === 'create') {
        await seasonService.createSeason(input as CreateSeasonInput);
      } else if (formModal.season) {
        await seasonService.updateSeason(formModal.season.id, input as UpdateSeasonInput);
      }
      closeFormModal();
      refresh();
    } finally {
      setActionLoading(false);
    }
  };

  // Detail & coverage modal handlers
  const openDetailModal = async (season: Season) => {
    setDetailModal({
      isOpen: true,
      season,
      coverage: null,
      loading: true,
    });
    try {
      const coverage = await seasonService.getSeasonHotelCoverage(season.id);
      setDetailModal((prev) => ({
        ...prev,
        coverage,
        loading: false,
      }));
    } catch {
      setDetailModal((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  };

  const closeDetailModal = () => {
    setDetailModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Duplicate modal handlers
  const openDuplicateModal = (season: Season) => {
    setDuplicateModal({
      isOpen: true,
      season,
    });
  };

  const closeDuplicateModal = () => {
    setDuplicateModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleDuplicateSeason = async (input: DuplicateSeasonInput) => {
    setActionLoading(true);
    try {
      await seasonService.duplicateSeason(input);
      closeDuplicateModal();
      refresh();
    } finally {
      setActionLoading(false);
    }
  };

  // Delete modal handlers
  const openDeleteModal = (season: Season) => {
    setDeleteModal({
      isOpen: true,
      season,
    });
  };

  const closeDeleteModal = () => {
    setDeleteModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleDeleteSeason = async (id: Id) => {
    setActionLoading(true);
    try {
      await seasonService.deleteSeason(id);
      closeDeleteModal();
      refresh();
    } finally {
      setActionLoading(false);
    }
  };

  // Quick toggle status
  const handleToggleStatus = async (id: Id) => {
    setActionLoading(true);
    try {
      await seasonService.toggleSeasonStatus(id);
      refresh();
    } finally {
      setActionLoading(false);
    }
  };

  return {
    items,
    total,
    loading,
    error,
    stats,
    statsLoading,
    query,
    actionLoading,
    updateQuery,
    resetFilters,
    refresh,
    // Modals
    formModal,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveSeason,
    detailModal,
    openDetailModal,
    closeDetailModal,
    duplicateModal,
    openDuplicateModal,
    closeDuplicateModal,
    handleDuplicateSeason,
    deleteModal,
    openDeleteModal,
    closeDeleteModal,
    handleDeleteSeason,
    handleToggleStatus,
  };
}
