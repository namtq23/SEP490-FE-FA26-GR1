import { useState, useEffect, useCallback } from 'react';
import type { Id } from '@/types/common';
import type {
  PartnerDetail,
  UpdatePartnerInput,
  CreateServiceItemInput,
  UpdateServiceItemInput,
} from '../services/partner.types';
import { partnerService } from '../services/partner.service';

export function usePartnerDetail(id?: Id) {
  const [partner, setPartner] = useState<PartnerDetail>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const loadPartner = useCallback(async () => {
    if (!id) {
      setError('Thiếu mã đối tác');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      const data = await partnerService.getPartnerDetail(id);
      setPartner(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tải dữ liệu đối tác');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPartner();
  }, [loadPartner]);

  const updatePartner = async (input: UpdatePartnerInput) => {
    try {
      const updated = await partnerService.updatePartner(input);
      setPartner(updated);
      return updated;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const createServiceItem = async (input: CreateServiceItemInput) => {
    try {
      const newService = await partnerService.createServiceItem(input);
      setPartner((prev) => {
        if (!prev) return prev;
        const services = prev.services ? [...prev.services, newService] : [newService];
        return {
          ...prev,
          totalServices: services.length,
          services,
        };
      });
      return newService;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const updateServiceItem = async (input: UpdateServiceItemInput) => {
    try {
      const updatedService = await partnerService.updateServiceItem(input);
      setPartner((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          services: prev.services.map((s) => (s.id === input.id ? updatedService : s)),
        };
      });
      return updatedService;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const deleteServiceItem = async (serviceId: Id) => {
    if (!id) return;
    try {
      const res = await partnerService.deleteServiceItem(id, serviceId);
      setPartner((prev) => {
        if (!prev) return prev;
        const services = prev.services.filter((s) => s.id !== serviceId);
        return {
          ...prev,
          totalServices: services.length,
          services,
        };
      });
      return res;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  const toggleServiceItemStatus = async (serviceId: Id) => {
    if (!id) return;
    try {
      const res = await partnerService.toggleServiceItemStatus(id, serviceId);
      setPartner((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          services: prev.services.map((s) =>
            s.id === serviceId ? { ...s, isActive: res.isActive } : s
          ),
        };
      });
      return res;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  };

  return {
    partner,
    loading,
    error,
    reload: loadPartner,
    updatePartner,
    createServiceItem,
    updateServiceItem,
    deleteServiceItem,
    toggleServiceItemStatus,
  };
}
