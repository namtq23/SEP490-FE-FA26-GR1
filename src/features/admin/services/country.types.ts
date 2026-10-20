import type { Id, Paginated } from '@/types/common';

/** Khu vực = quốc gia trong danh mục (bảng country). NCC chọn khu vực từ đây. */
export interface Country {
  id: Id;
  /** ISO 3166-1 alpha-2, vd VN. */
  code: string;
  name: string;
  nameEn: string | null;
  supplierCount: number;
}

/** Một quốc gia trong danh sách chuẩn ISO để admin chọn khi thêm khu vực. */
export interface CountryReference {
  code: string;
  name: string;
  nameEn: string;
  /** Đã có trong danh mục khu vực. */
  added: boolean;
}

/** Gợi ý địa chỉ (BE: VN qua Goong, nước khác qua OpenStreetMap) — chỉ trong khu vực của danh mục. */
export interface AddressSuggestion {
  label: string;
  description: string | null;
  countryCode: string;
  /** Khu vực (id trong danh mục) của địa chỉ — để tự điền ô Khu vực. */
  countryId: Id;
  placeId: string;
}

export interface CountryQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface CountryService {
  page(query: CountryQuery): Promise<Paginated<Country>>;
  reference(search: string): Promise<CountryReference[]>;
  create(code: string): Promise<Country>;
  rename(id: Id, name: string): Promise<Country>;
  remove(id: Id): Promise<void>;
  /** `countryId` rỗng → gợi ý trong mọi khu vực của danh mục. */
  suggestAddresses(q: string, countryId?: Id): Promise<AddressSuggestion[]>;
}
