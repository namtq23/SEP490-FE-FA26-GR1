import type { Id, Paginated } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import { quotationFixtures } from '../mocks/quotation.fixture';
import type { Quotation, QuotationDraft, QuotationQuery, QuotationService, QuoteStatus } from './quotation.types';

const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
const storageKey = 'erp-travel-quotations-mock-v1';
function loadDb(): Quotation[] {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed as Quotation[];
    }
  } catch { /* Dùng dữ liệu mẫu nếu storage không khả dụng. */ }
  return structuredClone(quotationFixtures);
}
const db: Quotation[] = loadDb();
const clone = <T,>(value: T): T => structuredClone(value);
const persist = () => {
  try { localStorage.setItem(storageKey, JSON.stringify(db)); }
  catch { /* Phiên mock vẫn hoạt động nếu storage bị chặn. */ }
};

export const quotationMockService: QuotationService = {
  async list(query: QuotationQuery = {}): Promise<Paginated<Quotation>> {
    await delay();
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, query.pageSize ?? 10);
    const search = (query.search ?? '').trim().toLocaleLowerCase('vi');
    const filtered = db.filter((quote) =>
      (query.status === 'all' || !query.status || quote.status === query.status) &&
      (!search || [quote.code, quote.partnerName, quote.tourName, quote.itinerary].some((value) => value.toLocaleLowerCase('vi').includes(search)))
    ).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { items: clone(filtered.slice((page - 1) * pageSize, page * pageSize)), total: filtered.length, page, pageSize };
  },
  async getById(id: Id) {
    await delay();
    const found = db.find((quote) => quote.id === id);
    if (!found) throw new Error('Không tìm thấy báo giá.');
    return clone(found);
  },
  async create(draft: QuotationDraft) {
    await delay();
    const next = Math.max(0, ...db.map((quote) => Number(quote.code.split('-').at(-1)) || 0)) + 1;
    const quote: Quotation = { ...clone(draft), id: `q-${crypto.randomUUID()}`, code: `BG-${new Date().getFullYear()}-${String(next).padStart(3, '0')}`, status: 'draft', updatedAt: new Date().toISOString() };
    db.unshift(quote);
    persist();
    return clone(quote);
  },
  async update(id: Id, draft: QuotationDraft) {
    await delay();
    const index = db.findIndex((quote) => quote.id === id);
    if (index < 0) throw new Error('Không tìm thấy báo giá.');
    if (db[index].status === 'confirmed') throw new Error('Báo giá đã xác nhận không thể sửa trực tiếp.');
    db[index] = { ...db[index], ...clone(draft), updatedAt: new Date().toISOString() };
    persist();
    return clone(db[index]);
  },
  async changeStatus(id: Id, status: QuoteStatus) {
    await delay();
    const quote = db.find((item) => item.id === id);
    if (!quote) throw new Error('Không tìm thấy báo giá.');
    const allowed = (quote.status === 'draft' && status === 'sent') || (quote.status === 'sent' && status === 'confirmed');
    if (!allowed) throw new Error('Chuyển trạng thái báo giá không hợp lệ.');
    quote.status = status;
    quote.updatedAt = new Date().toISOString();
    if (status === 'sent') quote.sentAt = quote.updatedAt;
    if (status === 'confirmed') quote.confirmedAt = quote.updatedAt;
    persist();
    return clone(quote);
  },
};
