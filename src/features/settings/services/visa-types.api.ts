import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';

/** Loại visa của BE (`/catalog/visa-types`); `usageCount` = số dịch vụ visa đang dùng, để chặn xoá. */
export interface VisaTypeItem {
  id: Id;
  code: string;
  name: string;
  description: string | null;
  usageCount: number;
}

export interface VisaTypeInput {
  code: string;
  name: string;
  description?: string;
}

interface BeVisaType {
  id: number;
  code: string;
  name: string;
  description: string | null;
  usageCount: number;
}

const toItem = (be: BeVisaType): VisaTypeItem => ({ ...be, id: String(be.id) });
const toBody = (input: VisaTypeInput) => ({
  code: input.code,
  name: input.name,
  description: input.description ?? null,
});

export const visaTypesApi = {
  list: async () => (await httpClient.get<BeVisaType[]>('/catalog/visa-types')).map(toItem),
  create: async (input: VisaTypeInput) =>
    toItem(await httpClient.post<BeVisaType>('/catalog/visa-types', toBody(input))),
  update: async (id: Id, input: VisaTypeInput) =>
    toItem(await httpClient.patch<BeVisaType>(`/catalog/visa-types/${id}`, toBody(input))),
  remove: (id: Id) => httpClient.delete<void>(`/catalog/visa-types/${id}`),
};
