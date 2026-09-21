import { useState, useEffect, useCallback } from 'react';
import type { Id } from '@/types/common';
import type {
  HotelDetail,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
  UpdateHotelInput,
} from '../services/hotel.types';
import { hotelService } from '../services/hotel.service';

export function useHotelDetail(id?: Id) {
  const [hotel, setHotel] = useState<HotelDetail>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const loadHotel = useCallback(async () => {
    if (!id) {
      setError('Thiếu mã khách sạn');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      const data = await hotelService.getHotelDetail(id);
      setHotel(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tải dữ liệu khách sạn');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadHotel();
  }, [loadHotel]);

  const updateHotel = async (input: UpdateHotelInput) => {
    try {
      const updated = await hotelService.updateHotel(input);
      setHotel(updated);
      return updated;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const createRoomType = async (input: CreateRoomTypeInput) => {
    try {
      const newRoom = await hotelService.createRoomType(input);
      setHotel((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          totalRoomTypes: prev.roomTypes.length + 1,
          roomTypes: [...prev.roomTypes, newRoom],
        };
      });
      return newRoom;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const updateRoomType = async (input: UpdateRoomTypeInput) => {
    try {
      const updated = await hotelService.updateRoomType(input);
      setHotel((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          roomTypes: prev.roomTypes.map((r) => (r.id === updated.id ? updated : r)),
        };
      });
      return updated;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const deleteRoomType = async (hotelId: Id, roomTypeId: Id) => {
    try {
      await hotelService.deleteRoomType(hotelId, roomTypeId);
      setHotel((prev) => {
        if (!prev) return prev;
        const newRooms = prev.roomTypes.filter((r) => r.id !== roomTypeId);
        return {
          ...prev,
          totalRoomTypes: newRooms.length,
          roomTypes: newRooms,
        };
      });
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const toggleRoomTypeStatus = async (hotelId: Id, roomTypeId: Id) => {
    try {
      const res = await hotelService.toggleRoomTypeStatus(hotelId, roomTypeId);
      setHotel((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          roomTypes: prev.roomTypes.map((r) =>
            r.id === roomTypeId ? { ...r, isActive: res.isActive } : r
          ),
        };
      });
      return res;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  return {
    hotel,
    loading,
    error,
    updateHotel,
    createRoomType,
    updateRoomType,
    deleteRoomType,
    toggleRoomTypeStatus,
    reload: loadHotel,
  };
}
