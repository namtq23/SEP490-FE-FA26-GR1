import { Checkbox } from '@/components/ui/checkbox';
import type { Id } from '@/types/common';
import type { Quotation } from '../../services/quotation.types';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { itemNames } from '../itinerary/item-meta';

interface AppliedRuleListProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  /** Tên quy tắc (để hiện quy tắc đã bị bỏ áp hết trên mọi dòng). */
  ruleNames: Map<Id, string>;
  editable: boolean;
  onToggle: (ruleId: Id, enabled: boolean, name: string) => void;
}

interface RuleEntry {
  ruleId: Id;
  name: string;
  enabled: boolean;
  detail: string;
  reason?: string;
}

/** Danh sách quy tắc đã áp (checkbox) — bỏ chọn ở đây bỏ áp trên mọi dòng của quy tắc, cần lý do. */
export function AppliedRuleList({ quote, calculation, ruleNames, editable, onToggle }: AppliedRuleListProps) {
  const describe = (ruleId: Id): string => {
    const hits = calculation.items.filter(
      (c) => c.adjustments.some((a) => a.ruleId === ruleId) || c.focFromRuleId === ruleId,
    );
    const days = [...new Set(hits.map((c) => c.dayNo))].sort((a, b) => a - b);
    if (hits.length === 1) {
      const item = quote.items.find((i) => i.id === hits[0].itemId);
      const basis = hits[0].adjustments.find((a) => a.ruleId === ruleId)?.basis;
      return [`Ngày ${hits[0].dayNo}`, item && itemNames(item).primary.split(' ')[0], basis]
        .filter(Boolean)
        .join(' · ');
    }
    return `${hits.length} dịch vụ · Ngày ${days.join(', ')}`;
  };

  const entries: RuleEntry[] = calculation.appliedRules.map((r) => ({
    ruleId: r.ruleId,
    name: r.ruleName,
    enabled: r.enabled,
    detail: describe(r.ruleId),
  }));
  // Quy tắc đã bị bỏ áp trên mọi dòng (FOC, markup) không còn trong appliedRules → vẫn liệt kê để áp lại.
  const off = quote.ruleDecisions.filter((d) => !d.enabled && !entries.some((e) => e.ruleId === d.ruleId));
  for (const ruleId of new Set(off.map((d) => d.ruleId))) {
    const decisions = off.filter((d) => d.ruleId === ruleId);
    entries.push({
      ruleId,
      name: ruleNames.get(ruleId) ?? 'Quy tắc',
      enabled: false,
      detail: `${decisions.length} dịch vụ`,
      reason: decisions[0]?.reason,
    });
  }
  if (!entries.length) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-sans text-caption font-semibold text-ink-2">Quy tắc đã áp</p>
      <ul className="flex flex-col gap-2">
        {entries.map((e) => (
          <li key={e.ruleId} className="flex items-start gap-2">
            <Checkbox
              id={`rule-${e.ruleId}`}
              checked={e.enabled}
              disabled={!editable}
              onCheckedChange={(v) => onToggle(e.ruleId, v === true, e.name)}
              className="mt-0.5"
            />
            <label htmlFor={`rule-${e.ruleId}`} className="min-w-0 text-body">
              <span className={e.enabled ? 'text-ink' : 'text-ink-3 line-through'}>{e.name}</span>
              <span className="block text-caption text-ink-3">
                {e.detail}
                {!e.enabled && e.reason ? ` · Bỏ áp: ${e.reason}` : ''}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
