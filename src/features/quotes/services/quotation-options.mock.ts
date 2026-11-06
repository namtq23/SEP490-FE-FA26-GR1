import { now } from '@/lib/clock';
import { MockError, newId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import { buildRateEntries } from '@/features/rates/services/rate.mock';
import type { RateEntry } from '@/features/rates/services/rate.types';
import type { Id } from '@/types/common';
import { addOptionVariant, createOption, removeOption, renameOption } from '../utils/option-ops';
import { validateTiers } from '../utils/pax-tiers';
import { replaceWithChoice } from '../utils/swap';
import { nextOptionCode } from '../utils/tour-options';
import { editableQuote, findQuote, serviceDateOfDay, touch } from './quotation-helpers.mock';
import type { QuotationService } from './quotation.service';
import type { Quotation, RateChoice } from './quotation.types';

type OptionOps = Pick<
  QuotationService,
  | 'rateChoices'
  | 'vehicleChoices'
  | 'replaceItem'
  | 'addOptionVariant'
  | 'createOption'
  | 'renameOption'
  | 'removeOption'
  | 'setPaxTiers'
>;

/** Ô Kho giá + thuộc tính mục dịch vụ (tên EN/中文, số chỗ xe). */
function toChoice(db: Readonly<MockDb>, entry: RateEntry): RateChoice {
  const item = db.serviceItems.find((i) => i.id === entry.serviceItemId);
  return {
    cellId: entry.cellId,
    sheetId: entry.sheetId,
    sheetVersion: entry.sheetVersion,
    supplierId: entry.supplierId,
    supplierName: entry.supplierName,
    serviceItemId: entry.serviceItemId,
    serviceCode: entry.serviceCode,
    serviceName: entry.serviceName,
    serviceNameEn: item?.nameEn,
    serviceNameZh: item?.nameZh,
    serviceType: entry.serviceType,
    regionId: entry.regionId,
    vehicleRegionId: entry.vehicleRegionId,
    starTierId: entry.starTierId,
    segmentId: entry.segmentId,
    seasonId: entry.seasonId,
    contractCode: entry.contractCode,
    contractValidTo: entry.contractValidTo,
    currency: entry.currency,
    net: entry.net,
    singleSupplement: entry.singleSupplement,
    focPolicy: entry.focPolicy,
    extraKmPrice: entry.extraKmPrice,
    validFrom: entry.validFrom,
    validTo: entry.validTo,
    validity: entry.validity,
    seats: item?.type === 'vehicle' ? item.seats : undefined,
  };
}

/** Ô giá của dòng theo ngày dùng; ô phải còn trong Kho giá. */
function choiceFor(db: Readonly<MockDb>, quote: Quotation, itemId: Id, cellId: Id): RateChoice {
  const item = quote.items.find((i) => i.id === itemId);
  if (!item) throw new MockError('Không tìm thấy dòng báo giá');
  const entry = buildRateEntries(db, serviceDateOfDay(quote, item.dayNo)).find((e) => e.cellId === cellId);
  if (!entry) throw new MockError('Không tìm thấy giá trong Kho giá');
  if (entry.serviceType !== item.serviceType) throw new MockError('Chỉ đổi sang dịch vụ cùng loại');
  return toChoice(db, entry);
}

/** Ghi đè các trường phương án/dòng của báo giá trong kho bằng bản mới (thuần) đã tính. */
function commit(quote: Quotation, next: Quotation): Quotation {
  Object.assign(quote, {
    items: next.items,
    ruleDecisions: next.ruleDecisions,
    options: next.options,
    selectedOption: next.selectedOption,
  });
  return touch(quote);
}

const wrap = <T>(run: () => T): T => {
  try {
    return run();
  } catch (error) {
    if (error instanceof MockError) throw error;
    throw new MockError(error instanceof Error ? error.message : String(error));
  }
};

export const quotationOptionsMock: OptionOps = {
  rateChoices: (query) =>
    respond(() =>
      mockStore.read((db) =>
        buildRateEntries(db, query.useDate)
          .filter((e) => e.serviceType === query.serviceType && e.segmentId === query.segmentId)
          .filter((e) => !query.regionId || e.regionId === query.regionId)
          .filter((e) => !query.supplierId || e.supplierId === query.supplierId)
          .filter((e) => e.validity === 'valid')
          .map((e) => toChoice(db, e)),
      ),
    ),
  vehicleChoices: (id) =>
    respond(() =>
      mockStore.read((db) => {
        const quote = findQuote(db as MockDb, id);
        const out: Record<Id, RateChoice[]> = {};
        for (const item of quote.items.filter((i) => i.serviceType === 'vehicle' && i.supplierId)) {
          out[item.id] = buildRateEntries(db, serviceDateOfDay(quote, item.dayNo))
            .filter((e) => e.supplierId === item.supplierId && e.serviceType === 'vehicle')
            .filter((e) => e.serviceName === item.serviceName && e.segmentId === quote.segmentId)
            .map((e) => toChoice(db, e));
        }
        return out;
      }),
    ),
  replaceItem: (id, itemId, cellId) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const choice = choiceFor(db, quote, itemId, cellId);
        quote.items = quote.items.map((i) => (i.id === itemId ? replaceWithChoice(i, choice, now()) : i));
        quote.ruleDecisions = quote.ruleDecisions.filter((d) => d.itemId !== itemId);
        return touch(quote);
      }),
    ),
  addOptionVariant: (id, itemId, cellId, target, name) =>
    respond(() =>
      mockStore.write(['quotations'], (db) =>
        wrap(() => {
          const quote = editableQuote(db, id);
          const choice = choiceFor(db, quote, itemId, cellId);
          const code = target === 'new' ? nextOptionCode(quote) : target;
          if (!code) throw new MockError('Tối đa 3 phương án');
          const added = addOptionVariant(quote, itemId, choice, code, now(), newId('qi'));
          const next = name?.trim() ? renameOption(added.quote, code, name) : added.quote;
          return commit(quote, next);
        }),
      ),
    ),
  createOption: (id, name) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const next = createOption(quote, name);
        if (!next) throw new MockError('Tối đa 3 phương án');
        return commit(quote, next);
      }),
    ),
  renameOption: (id, code, name) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        return commit(quote, renameOption(quote, code, name));
      }),
    ),
  removeOption: (id, code) =>
    respond(() =>
      mockStore.write(['quotations'], (db) =>
        wrap(() => {
          const quote = editableQuote(db, id);
          return commit(quote, removeOption(quote, code));
        }),
      ),
    ),
  setPaxTiers: (id, tiers, focPerPaying) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        const error = validateTiers(tiers);
        if (error) throw new MockError(error);
        if (!(focPerPaying >= 1 && Number.isInteger(focPerPaying))) {
          throw new MockError('Chính sách FOC: số khách trả tiền là số nguyên ≥ 1');
        }
        quote.paxTiers = tiers;
        quote.focPerPaying = focPerPaying;
        return touch(quote);
      }),
    ),
};
