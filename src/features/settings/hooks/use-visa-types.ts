import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { visaTypesApi, type VisaTypeInput } from '../services/visa-types.api';

export const visaTypeKeys = { all: ['catalog', 'visa-types'] as const };

/** Loại visa còn hiện ở dropdown form dịch vụ visa của NCC, nên phải làm mới thêm nhánh `suppliers`. */
const invalidate = [visaTypeKeys.all, ['visa-types'], ['suppliers']];

export const useVisaTypes = () =>
  useQuery({ queryKey: visaTypeKeys.all, queryFn: visaTypesApi.list, staleTime: 60_000 });

export const useSaveVisaType = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: VisaTypeInput }) =>
      id ? visaTypesApi.update(id, input) : visaTypesApi.create(input),
    { invalidate, successMessage: (t) => `Đã lưu loại visa ${t.name}` },
  );

export const useDeleteVisaType = () =>
  useServiceMutation(visaTypesApi.remove, { invalidate, successMessage: 'Đã xoá loại visa' });
