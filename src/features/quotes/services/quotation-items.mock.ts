import { now } from '@/lib/clock';
import { MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { buildRateEntries } from '@/features/rates/services/rate.mock';
import { editableQuote, itemFromRate, touch, serviceDateOfDay } from './quotation-helpers.mock';
import type { QuotationService } from './quotation.service';
import type { QuotationItem } from './quotation.types';
import { OPTION_CODES, optionOf } from '../utils/tour-options';

type ItemOps = Pick<
  QuotationService,
  | 'addRateItems'
  | 'addManualItem'
  | 'updateItem'
  | 'duplicateItem'
  | 'removeItem'
  | 'setSelectedOption'
  | 'setRuleDecision'
>;

function nextSort(items: QuotationItem[]): number {
  return items.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 1;
}

export const quotationItemsMock: ItemOps = {
  addRateItems: (id, dayNo, cellIds) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const all = buildRateEntries(db, serviceDateOfDay(quote, dayNo));
        // Giữ thứ tự Sale chọn: KS chọn trước là phương án A.
        const entries = cellIds.map((id) => all.find((e) => e.cellId === id)).filter((e) => e !== undefined);
        if (!entries.length) throw new MockError('Không tìm thấy giá trong Kho giá');
        for (const entry of entries) {
          const item = itemFromRate(db, entry, quote, dayNo, nextSort(quote.items));
          if (item.serviceType === 'hotel') {
            // Mỗi KS thêm vào một ngày lưu trú là một phương án (A, B, C).
            const used = new Set(
              quote.items.filter((i) => i.dayNo === dayNo && i.serviceType === 'hotel').map(optionOf),
            );
            const code = OPTION_CODES.find((c) => !used.has(c));
            if (!code) throw new MockError('Tối đa 3 phương án khách sạn mỗi đêm');
            item.option = code === 'A' ? undefined : code;
            if (!quote.options.some((o) => o.code === code)) quote.options.push({ code });
          }
          quote.items.push(item);
        }
        return touch(quote);
      }),
    ),
  addManualItem: (id, input) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        if (!(input.net > 0)) throw new MockError('Giá phải là số lớn hơn 0');
        quote.items.push({
          id: newId('qi'),
          dayNo: input.dayNo,
          sortOrder: nextSort(quote.items),
          serviceType: input.serviceType,
          source: input.source,
          supplierName: input.supplierName,
          serviceName: input.serviceName,
          snapshot: {
            currency: input.currency,
            net: input.net,
            singleSupplement: null,
            focPolicy: null,
            extraKmPrice: null,
            capturedAt: now(),
          },
          quantity: input.quantity,
          rooms: input.serviceType === 'hotel' ? input.quantity : undefined,
          nights: input.serviceType === 'hotel' ? 1 : undefined,
          focQty: null,
          quotedUnitUsd: null,
          option:
            input.serviceType === 'hotel' && input.hotelOption && input.hotelOption !== 'A'
              ? input.hotelOption
              : undefined,
        });
        return touch(quote);
      }),
    ),
  updateItem: (id, itemId, patch) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const item = quote.items.find((i) => i.id === itemId);
        if (!item) throw new MockError('Không tìm thấy dòng báo giá');
        Object.assign(item, patch);
        if (item.serviceType === 'hotel' && (patch.rooms !== undefined || patch.nights !== undefined)) {
          item.quantity = (item.rooms ?? 1) * (item.nights ?? 1);
        }
        if (patch.dayNo !== undefined && (patch.dayNo < 1 || patch.dayNo > quote.itinerary.length)) {
          throw new MockError('Ngày không hợp lệ');
        }
        return touch(quote);
      }),
    ),
  duplicateItem: (id, itemId) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const item = quote.items.find((i) => i.id === itemId);
        if (!item) throw new MockError('Không tìm thấy dòng báo giá');
        quote.items.push({ ...structuredClone(item), id: newId('qi'), sortOrder: nextSort(quote.items) });
        return touch(quote);
      }),
    ),
  removeItem: (id, itemId) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        quote.items = quote.items.filter((i) => i.id !== itemId);
        quote.ruleDecisions = quote.ruleDecisions.filter((d) => d.itemId !== itemId);
        return touch(quote);
      }),
    ),
  setSelectedOption: (id, code) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        if (!quote.options.some((o) => o.code === code)) quote.options.push({ code });
        quote.selectedOption = code;
        return touch(quote);
      }),
    ),
  setRuleDecision: (id, decision) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const actor = requireActor(db);
        const quote = editableQuote(db, id);
        if (!decision.enabled && !decision.reason?.trim()) throw new MockError('Nhập lý do bỏ áp quy tắc');
        quote.ruleDecisions = quote.ruleDecisions.filter(
          (d) => !(d.itemId === decision.itemId && d.ruleId === decision.ruleId),
        );
        if (!decision.enabled) quote.ruleDecisions.push({ ...decision, by: actor.id, at: now() });
        return touch(quote);
      }),
    ),
};
