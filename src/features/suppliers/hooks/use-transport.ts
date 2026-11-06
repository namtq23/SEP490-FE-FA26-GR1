import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import {
  createVehicleType,
  fetchVehicleTypes,
  getRouteDetail,
  updateVehicleType,
  type CreateVehicleTypeInput,
  type UpdateVehicleTypeInput,
} from '../services/transport.api';

export const transportKeys = {
  all: ['transport'] as const,
  vehicleTypes: () => [...transportKeys.all, 'vehicle-types'] as const,
  routeDetail: (id: Id) => [...transportKeys.all, 'route-detail', id] as const,
};

export const useVehicleTypes = () =>
  useQuery({
    queryKey: transportKeys.vehicleTypes(),
    queryFn: fetchVehicleTypes,
  });

export const useRouteDetail = (id: Id | undefined) =>
  useQuery({
    queryKey: transportKeys.routeDetail(id ?? ''),
    queryFn: () => getRouteDetail(id ?? ''),
    enabled: !!id,
  });

export const useCreateVehicleType = () =>
  useServiceMutation(
    (input: CreateVehicleTypeInput) => createVehicleType(input),
    {
      invalidate: [transportKeys.vehicleTypes(), ['suppliers']],
      successMessage: 'Đã thêm loại xe',
    },
  );

export const useUpdateVehicleType = () =>
  useServiceMutation(
    ({ id, input }: { id: number | string; input: UpdateVehicleTypeInput }) => updateVehicleType(id, input),
    {
      invalidate: [transportKeys.vehicleTypes(), ['suppliers']],
      successMessage: 'Đã cập nhật loại xe',
    },
  );
