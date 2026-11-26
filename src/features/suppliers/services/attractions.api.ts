import { HttpError, httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import type { AttractionTicket } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';

/** `Attraction` / `TicketType` của BE (`/suppliers/:id/attractions`, `/attractions/:id`, `/ticket-types/:id`). */
export interface ApiAttraction {
  id: number;
  supplierId: number;
  name: string;
  address: string | null;
}

export interface ApiTicketType {
  id: number;
  attractionId: number;
  name: string;
  visitorCategory: string | null;
  eligibilityConditions: string | null;
  currentPublishedPrice: { netPrice: number; currencyCode: string } | null;
}

/**
 * Loại vé BE → mục dịch vụ FE. `venue` = tên điểm tham quan chứa vé. Mã, tên EN/中文, ngưng dùng chưa có
 * cột ở BE/DB (BE-ATT-12); giá công bố lấy từ bảng giá (chỉ đọc).
 */
export function toTicketItem(
  t: ApiTicketType,
  supplierId: Id,
  venue: string,
  sortOrder = 0,
): AttractionTicket {
  return {
    id: String(t.id),
    supplierId,
    type: 'attraction',
    code: `TICKET-${t.id}`,
    name: t.name,
    active: (t as { isActive?: boolean }).isActive ?? true,
    sortOrder,
    venue,
    ticketType: t.name,
    publishedPriceVnd:
      t.currentPublishedPrice?.currencyCode === 'VND' ? t.currentPublishedPrice.netPrice : null,
    visitorCategory: t.visitorCategory ?? undefined,
    eligibilityConditions: t.eligibilityConditions ?? undefined,
    publishedPrice: t.currentPublishedPrice ?? undefined,
  };
}

export const toTicketBody = (item: Omit<AttractionTicket, 'id'>) => ({
  name: item.name,
  visitorCategory: item.visitorCategory ?? null,
  eligibilityConditions: item.eligibilityConditions ?? null,
});

const listAttractions = (supplierId: Id) =>
  httpClient.get<ApiAttraction[]>(`/suppliers/${supplierId}/attractions`);

/** Hồ sơ NCC cảnh điểm: loại vé của mọi điểm tham quan làm tab Dịch vụ. */
export async function withTickets(profile: SupplierProfile): Promise<SupplierProfile> {
  const attractions = await listAttractions(profile.supplier.id);
  const lists = await Promise.all(
    attractions.map(async (a) => ({
      a,
      tickets: await httpClient.get<ApiTicketType[]>(`/attractions/${a.id}/ticket-types`),
    })),
  );
  const items = lists.flatMap(({ a, tickets }) => tickets.map((t) => ({ t, venue: a.name })));
  return {
    ...profile,
    serviceCount: items.length,
    items: items.map(({ t, venue }, i) => toTicketItem(t, profile.supplier.id, venue, i + 1)),
  };
}

/** Chi tiết loại vé (sheet sửa luôn gọi theo id). */
export async function getTicket(id: Id): Promise<AttractionTicket> {
  const t = await httpClient.get<ApiTicketType & { attraction: { name: string }; supplier: { id: number } }>(
    `/ticket-types/${id}`,
  );
  return toTicketItem(t, String(t.supplier.id), t.attraction.name);
}

/** Điểm tham quan cùng tên của NCC; chưa có thì tạo (FE nhập điểm theo tên trên từng vé). */
async function attractionFor(supplierId: Id, venue: string) {
  const found = (await listAttractions(supplierId)).find(
    (a) => a.name.trim().toLowerCase() === venue.trim().toLowerCase(),
  );
  return (
    found ?? httpClient.post<ApiAttraction>(`/suppliers/${supplierId}/attractions`, { name: venue.trim() })
  );
}

export async function saveTicket(input: Omit<AttractionTicket, 'id'>, id?: Id): Promise<AttractionTicket> {
  if (id) {
    // BE không cho đổi điểm tham quan của vé (attractionId bất biến) → báo rõ thay vì bỏ qua thay đổi.
    const current = await getTicket(id);
    if (current.venue.trim().toLowerCase() !== input.venue.trim().toLowerCase())
      throw new HttpError(
        422,
        `Không đổi được điểm tham quan của vé (đang thuộc "${current.venue}") — tạo vé mới ở điểm khác`,
      );
    const t = await httpClient.patch<ApiTicketType>(`/ticket-types/${id}`, toTicketBody(input));
    return toTicketItem(t, input.supplierId, current.venue, input.sortOrder);
  }
  const attraction = await attractionFor(input.supplierId, input.venue);
  const t = await httpClient.post<ApiTicketType>(
    `/attractions/${attraction.id}/ticket-types`,
    toTicketBody(input),
  );
  return toTicketItem(t, input.supplierId, attraction.name, input.sortOrder);
}
