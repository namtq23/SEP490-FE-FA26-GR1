import { byId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { Id } from '@/types/common';
import { SCOPE_ATTRIBUTES, type PriceException, type PriceRule } from './rule.types';
import type { SheetRuleMatch, SheetRules } from './sheet-rules.types';

const SCOPE = new Set<string>(SCOPE_ATTRIBUTES);

/**
 * Bản mock giản lược của `GET /price-sheets/:id/rules`: chỉ lọc theo loại dịch vụ, NCC, trạng thái và
 * phân khúc có giá — không xét hạng sao/mùa/khu vực như BE.
 */
export const sheetRulesMock = {
  forSheet: (sheetId: Id): Promise<SheetRules> =>
    respond(() =>
      mockStore.read((db) => {
        const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
        const season = byId(db.seasons, sheet.seasonId, 'mùa');
        const priced = [
          ...new Set(
            db.priceCells
              .filter((c) => c.sheetId === sheet.id && (c.commonPrice != null || c.offerPrice != null))
              .map((c) => c.segmentId),
          ),
        ];
        const match = (
          rule: PriceRule | PriceException,
          source: SheetRuleMatch['source'],
        ): SheetRuleMatch | null => {
          const seg = rule.conditions.find((c) => c.attribute === 'segment');
          const segmentIds = seg ? priced.filter((id) => seg.values?.includes(id)) : [];
          if (seg && segmentIds.length === 0) return null;
          return {
            rule,
            source,
            segmentIds,
            pendingConditions: rule.conditions.filter((c) => !SCOPE.has(c.attribute)),
          };
        };
        const applies = (r: PriceRule) => r.status === 'active' && r.serviceTypes.includes(sheet.serviceType);
        const rules = [
          ...db.exceptions
            .filter((e) => e.supplierId === sheet.supplierId && applies(e))
            .map((e) => match(e, 'supplier')),
          ...db.rules.filter(applies).map((r) => match(r, 'general')),
        ].filter((m): m is SheetRuleMatch => m !== null);
        return { segmentIds: priced, periodFrom: season.startDate, periodTo: season.endDate, rules };
      }),
    ),
};
