import { httpClient } from '@/lib/http-client';
import type { Id, Paginated } from '@/types/common';

export type VisaDocumentType = 'BORDER_PASS' | 'OTHER';
export const DOCUMENT_TYPE_LABELS: Record<VisaDocumentType, string> = {
  BORDER_PASS: 'Sổ thông hành',
  OTHER: 'Giấy tờ khác',
};

/** Khu vực miễn visa cho một quốc tịch + loại giấy tờ (`/catalog/visa-exemptions`). */
export interface VisaExemptionItem {
  id: Id;
  administrativeAreaId: Id;
  administrativeAreaName: string;
  /** null = áp dụng cho mọi quốc tịch. */
  nationalityCountryId: Id | null;
  nationalityCountryName: string | null;
  documentType: VisaDocumentType;
  maxStayDays: number | null;
  note: string | null;
  disabled: boolean;
}

export interface VisaExemptionInput {
  administrativeAreaId?: Id;
  nationalityCountryId?: Id;
  documentType: VisaDocumentType;
  maxStayDays?: number;
  note?: string;
}

export interface AreaItem {
  id: Id;
  countryId: Id;
  countryName: string;
  name: string;
}
export interface CountryOption {
  id: Id;
  name: string;
}
export interface VisaRequirements {
  visaRequired: boolean;
  notExemptAreaIds: Id[];
  exemptions: VisaExemptionItem[];
}

interface BeExemption {
  id: number;
  administrativeAreaId: number;
  administrativeAreaName: string;
  nationalityCountryId: number | null;
  nationalityCountryName: string | null;
  documentType: VisaDocumentType;
  maxStayDays: number | null;
  note: string | null;
  disabled: boolean;
}
interface BeArea {
  id: number;
  countryId: number;
  countryName: string;
  name: string;
}

const toExemption = (e: BeExemption): VisaExemptionItem => ({
  ...e,
  id: String(e.id),
  administrativeAreaId: String(e.administrativeAreaId),
  nationalityCountryId: e.nationalityCountryId === null ? null : String(e.nationalityCountryId),
});
const toArea = (a: BeArea): AreaItem => ({ ...a, id: String(a.id), countryId: String(a.countryId) });
const toBody = (i: VisaExemptionInput) => ({
  ...(i.administrativeAreaId ? { administrativeAreaId: Number(i.administrativeAreaId) } : {}),
  ...(i.nationalityCountryId ? { nationalityCountryId: Number(i.nationalityCountryId) } : {}),
  documentType: i.documentType,
  maxStayDays: i.maxStayDays ?? null,
  note: i.note ?? null,
});

export const visaExemptionsApi = {
  list: async () =>
    (await httpClient.get<BeExemption[]>('/catalog/visa-exemptions', { includeDisabled: 'true' })).map(
      toExemption,
    ),
  create: async (input: VisaExemptionInput) =>
    toExemption(await httpClient.post<BeExemption>('/catalog/visa-exemptions', toBody(input))),
  update: async (id: Id, input: VisaExemptionInput & { disabled?: boolean }) => {
    // BE không cho đổi khu vực/quốc tịch khi sửa (strict) → chỉ gửi các trường sửa được.
    const {
      administrativeAreaId: _a,
      nationalityCountryId: _n,
      ...rest
    } = toBody(input) as Record<string, unknown>;
    void _a;
    void _n;
    return toExemption(
      await httpClient.patch<BeExemption>(`/catalog/visa-exemptions/${id}`, {
        ...rest,
        ...(input.disabled === undefined ? {} : { disabled: input.disabled }),
      }),
    );
  },
  remove: (id: Id) => httpClient.delete<void>(`/catalog/visa-exemptions/${id}`),

  areas: async () => (await httpClient.get<BeArea[]>('/catalog/administrative-areas')).map(toArea),
  createArea: async (input: { countryId: Id; name: string }) =>
    toArea(
      await httpClient.post<BeArea>('/catalog/administrative-areas', {
        countryId: Number(input.countryId),
        name: input.name,
      }),
    ),
  renameArea: async (input: { id: Id; name: string }) =>
    toArea(await httpClient.patch<BeArea>(`/catalog/administrative-areas/${input.id}`, { name: input.name })),
  removeArea: (id: Id) => httpClient.delete<void>(`/catalog/administrative-areas/${id}`),

  /** Quốc gia đã thêm ở Quản trị › Khu vực (≤100 nên lấy một trang). */
  countries: async (): Promise<CountryOption[]> =>
    (
      await httpClient.get<Paginated<{ id: number; name: string }>>('/catalog/countries', { pageSize: 100 })
    ).data.map((c) => ({ id: String(c.id), name: c.name })),

  requirements: async (nationalityCountryId: Id, areaIds: Id[]): Promise<VisaRequirements> => {
    const r = await httpClient.get<{
      visaRequired: boolean;
      notExemptAreaIds: number[];
      exemptions: BeExemption[];
    }>('/visa/requirements', {
      nationalityCountryId: Number(nationalityCountryId),
      areaIds: areaIds.join(','),
    });
    return {
      visaRequired: r.visaRequired,
      notExemptAreaIds: r.notExemptAreaIds.map(String),
      exemptions: r.exemptions.map(toExemption),
    };
  },
};
