import { useState, useEffect, useCallback } from 'react';
import type { Id, Paginated } from '@/types/common';
import type {
  PartnerSummary,
  PartnerOverviewStats,
  PartnerQuery,
  PartnerType,
  PartnerTier,
  ContractStatus,
  CreatePartnerInput,
  UpdatePartnerInput,
} from '../services/partner.types';
import { partnerService } from '../services/partner.service';

const initialStats: PartnerOverviewStats = {
  totalPartners: 0,
  activePartners: 0,
  restaurantCount: 0,
  transportCount: 0,
  attractionCount: 0,
  hotelCount: 0,
  guideCount: 0,
  strategicCount: 0,
  expiringContractsCount: 0,
};

export function usePartners(initialQuery: PartnerQuery = {}) {
  const [data, setData] = useState<Paginated<PartnerSummary>>();
  const [stats, setStats] = useState<PartnerOverviewStats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [query, setQuery] = useState<PartnerQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    serviceType: 'all',
    area: 'all',
    tier: 'all',
    contractStatus: 'all',
    status: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);

    Promise.all([
      partnerService.getPartners(query),
      partnerService.getPartnerStats(),
    ])
      .then(([partnersData, statsData]) => {
        setData(partnersData);
        setStats(statsData);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Có lỗi khi tải danh sách đối tác');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setSearch = (search: string) => {
    setQuery((prev) => ({ ...prev, search, page: 1 }));
  };

  const setServiceType = (serviceType: PartnerType | 'all') => {
    setQuery((prev) => ({ ...prev, serviceType, page: 1 }));
  };

  const setArea = (area: string) => {
    setQuery((prev) => ({ ...prev, area, page: 1 }));
  };

  const setTier = (tier: PartnerTier | 'all') => {
    setQuery((prev) => ({ ...prev, tier, page: 1 }));
  };

  const setContractStatus = (contractStatus: ContractStatus | 'all') => {
    setQuery((prev) => ({ ...prev, contractStatus, page: 1 }));
  };

  const setStatus = (status: 'active' | 'inactive' | 'all') => {
    setQuery((prev) => ({ ...prev, status, page: 1 }));
  };

  const setPage = (page: number) => {
    setQuery((prev) => ({ ...prev, page }));
  };

  const resetFilters = () => {
    setQuery({
      page: 1,
      pageSize: 10,
      search: '',
      serviceType: 'all',
      area: 'all',
      tier: 'all',
      contractStatus: 'all',
      status: 'all',
    });
  };

  const togglePartnerStatus = async (id: Id) => {
    try {
      const res = await partnerService.togglePartnerStatus(id);
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === id ? { ...item, isActive: res.isActive } : item
          ),
        };
      });
      // Refresh stats in background
      partnerService.getPartnerStats().then(setStats).catch(() => {});
      return res;
    } catch (err) {
      throw err instanceof Error ? err : new Error('Không thể thay đổi trạng thái đối tác');
    }
  };

  const createPartner = async (input: CreatePartnerInput) => {
    try {
      const newPartner = await partnerService.createPartner(input);
      reload();
      return newPartner;
    } catch (err) {
      throw err instanceof Error ? err : new Error('Không thể tạo đối tác');
    }
  };

  const updatePartner = async (input: UpdatePartnerInput) => {
    try {
      const updated = await partnerService.updatePartner(input);
      reload();
      return updated;
    } catch (err) {
      throw err instanceof Error ? err : new Error('Không thể cập nhật đối tác');
    }
  };

  const deletePartner = async (id: Id) => {
    try {
      const res = await partnerService.deletePartner(id);
      reload();
      return res;
    } catch (err) {
      throw err instanceof Error ? err : new Error('Không thể xóa đối tác');
    }
  };

  return {
    data,
    stats,
    loading,
    error,
    query,
    setSearch,
    setServiceType,
    setArea,
    setTier,
    setContractStatus,
    setStatus,
    setPage,
    resetFilters,
    reload,
    togglePartnerStatus,
    createPartner,
    updatePartner,
    deletePartner,
  };
}
