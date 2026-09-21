import { useState, useEffect, useCallback } from 'react';
import type { Paginated } from '@/types/common';
import type {
  HotelSummary,
  HotelOverviewStats,
  HotelQuery,
  CreateHotelInput,
  UpdateHotelInput,
  StarRating,
  FiveStarClass,
  ContractStatus,
} from '../services/hotel.types';
import { hotelService } from '../services/hotel.service';

const initialStats: HotelOverviewStats = {
  totalHotels: 0,
  fiveStarCount: 0,
  fiveStarInternational: 0,
  fiveStarLocal: 0,
  fiveStarNearThreshold: 0,
  totalRoomTypes: 0,
  priceCoveragePercent: 0,
  expiringContractsCount: 0,
  activeHotelsCount: 0,
};

export function useHotels(initialQuery: HotelQuery = {}) {
  const [data, setData] = useState<Paginated<HotelSummary>>();
  const [stats, setStats] = useState<HotelOverviewStats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [query, setQuery] = useState<HotelQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    area: 'all',
    star: 'all',
    fiveStarClass: 'all',
    contractStatus: 'all',
    status: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);

    Promise.all([
      hotelService.getHotels(query),
      hotelService.getHotelStats(),
    ])
      .then(([hotelsData, statsData]) => {
        setData(hotelsData);
        setStats(statsData);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Có lỗi khi tải danh sách khách sạn');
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

  const setArea = (area: string) => {
    setQuery((prev) => ({ ...prev, area, page: 1 }));
  };

  const setStar = (star: StarRating | 'all') => {
    setQuery((prev) => ({ ...prev, star, page: 1 }));
  };

  const setFiveStarClass = (fiveStarClass: FiveStarClass | 'all') => {
    setQuery((prev) => ({ ...prev, fiveStarClass, page: 1 }));
  };

  const setContractStatus = (contractStatus: ContractStatus | 'all') => {
    setQuery((prev) => ({ ...prev, contractStatus, page: 1 }));
  };

  const setStatus = (status: 'active' | 'inactive' | 'all') => {
    setQuery((prev) => ({ ...prev, status, page: 1 }));
  };

  const toggleStatus = async (id: string) => {
    try {
      const result = await hotelService.toggleHotelStatus(id);
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === id ? { ...item, isActive: result.isActive } : item
          ),
        };
      });
      // Cập nhật lại stats
      hotelService.getHotelStats().then(setStats);
      return result;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const createHotel = async (input: CreateHotelInput) => {
    try {
      const created = await hotelService.createHotel(input);
      reload();
      return created;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const updateHotel = async (input: UpdateHotelInput) => {
    try {
      const updated = await hotelService.updateHotel(input);
      reload();
      return updated;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const deleteHotel = async (id: string) => {
    try {
      await hotelService.deleteHotel(id);
      reload();
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  return {
    data,
    stats,
    loading,
    error,
    query,
    setQuery,
    setSearch,
    setArea,
    setStar,
    setFiveStarClass,
    setContractStatus,
    setStatus,
    toggleStatus,
    createHotel,
    updateHotel,
    deleteHotel,
    reload,
  };
}
