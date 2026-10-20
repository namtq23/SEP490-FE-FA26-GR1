import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { countryService } from '../services/country.service';
import type { CountryQuery } from '../services/country.types';

export const countryKeys = {
  all: ['catalog', 'countries'] as const,
  page: (q: CountryQuery) => [...countryKeys.all, 'page', q] as const,
};

/** Danh mục khu vực có phân trang + tìm kiếm phía server. */
export const useCountryPage = (query: CountryQuery) =>
  useQuery({
    queryKey: countryKeys.page(query),
    queryFn: () => countryService.page(query),
    placeholderData: keepPreviousData,
  });

// Khu vực đổi → làm mới ô Khu vực của form NCC (['catalog', 'regions']) và danh sách NCC.
const invalidate = [countryKeys.all, ['catalog', 'regions'], ['suppliers']];

export const useCreateCountry = () =>
  useServiceMutation((code: string) => countryService.create(code), {
    invalidate,
    successMessage: (c) => `Đã thêm ${c.name}`,
    fieldErrorsInForm: true,
  });

export const useRenameCountry = () =>
  useServiceMutation(({ id, name }: { id: Id; name: string }) => countryService.rename(id, name), {
    invalidate,
  });

export const useDeleteCountry = () =>
  useServiceMutation((id: Id) => countryService.remove(id), {
    invalidate,
    successMessage: 'Đã xoá khu vực',
  });
