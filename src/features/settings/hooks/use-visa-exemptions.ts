import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { visaExemptionsApi, type VisaExemptionInput } from '../services/visa-exemptions.api';

export const exemptionKeys = {
  all: ['catalog', 'visa-exemptions'] as const,
  areas: ['catalog', 'administrative-areas'] as const,
  countries: ['catalog', 'countries-options'] as const,
};
const invalidate = [exemptionKeys.all];
const invalidateAreas = [exemptionKeys.areas, exemptionKeys.all];

export const useVisaExemptions = () =>
  useQuery({ queryKey: exemptionKeys.all, queryFn: visaExemptionsApi.list, staleTime: 30_000 });
export const useAreas = () =>
  useQuery({ queryKey: exemptionKeys.areas, queryFn: visaExemptionsApi.areas, staleTime: 30_000 });
export const useCountryOptions = () =>
  useQuery({ queryKey: exemptionKeys.countries, queryFn: visaExemptionsApi.countries, staleTime: 60_000 });

export const useSaveVisaExemption = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: VisaExemptionInput }) =>
      id ? visaExemptionsApi.update(id, input) : visaExemptionsApi.create(input),
    { invalidate, successMessage: 'Đã lưu khu vực miễn visa' },
  );
export const useSetVisaExemptionDisabled = () =>
  useServiceMutation(
    ({ id, disabled, input }: { id: Id; disabled: boolean; input: VisaExemptionInput }) =>
      visaExemptionsApi.update(id, { ...input, disabled }),
    {
      invalidate,
      successMessage: (e) => (e.disabled ? 'Đã ngừng áp dụng miễn visa' : 'Đã áp dụng lại miễn visa'),
    },
  );
export const useDeleteVisaExemption = () =>
  useServiceMutation(visaExemptionsApi.remove, { invalidate, successMessage: 'Đã xoá khu vực miễn visa' });

export const useCreateArea = () =>
  useServiceMutation(visaExemptionsApi.createArea, {
    invalidate: invalidateAreas,
    successMessage: (a) => `Đã thêm khu vực ${a.name}`,
  });
export const useRenameArea = () =>
  useServiceMutation(visaExemptionsApi.renameArea, {
    invalidate: invalidateAreas,
    successMessage: (a) => `Đã đổi tên khu vực thành ${a.name}`,
  });
export const useDeleteArea = () =>
  useServiceMutation(visaExemptionsApi.removeArea, {
    invalidate: invalidateAreas,
    successMessage: 'Đã xoá khu vực',
  });

export const useCheckRequirements = () =>
  useServiceMutation(
    ({ nationalityCountryId, areaIds }: { nationalityCountryId: Id; areaIds: Id[] }) =>
      visaExemptionsApi.requirements(nationalityCountryId, areaIds),
    { successMessage: false },
  );
