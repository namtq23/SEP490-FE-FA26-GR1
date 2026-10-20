import { httpClient } from '@/lib/http-client';
import type { Paginated } from '@/types/common';
import type { AddressSuggestion, Country, CountryReference, CountryService } from './country.types';

/** `Country` của BE (`/catalog/countries`) — id số → chuỗi như mọi id ở FE. */
interface ApiCountry {
  id: number;
  code: string;
  name: string;
  nameEn: string | null;
  supplierCount: number;
}

const toCountry = (c: ApiCountry): Country => ({ ...c, id: String(c.id) });

export const countryApi: CountryService = {
  page: async ({ search, page, pageSize }) => {
    const res = await httpClient.get<Paginated<ApiCountry>>('/catalog/countries', {
      search: search?.trim() || undefined,
      page,
      pageSize,
    });
    return { data: res.data.map(toCountry), meta: res.meta };
  },
  reference: (search) =>
    httpClient.get<CountryReference[]>('/catalog/countries/reference', {
      search: search.trim() || undefined,
      limit: 20,
    }),
  create: async (code) => toCountry(await httpClient.post<ApiCountry>('/catalog/countries', { code })),
  rename: async (id, name) =>
    toCountry(await httpClient.patch<ApiCountry>(`/catalog/countries/${id}`, { name })),
  remove: (id) => httpClient.delete<void>(`/catalog/countries/${id}`),
  suggestAddresses: async (q, countryId) =>
    (
      await httpClient.get<(Omit<AddressSuggestion, 'countryId'> & { countryId: number })[]>(
        '/catalog/address-suggestions',
        { q, countryId: countryId ? Number(countryId) : undefined },
      )
    ).map((s) => ({ ...s, countryId: String(s.countryId) })),
};
