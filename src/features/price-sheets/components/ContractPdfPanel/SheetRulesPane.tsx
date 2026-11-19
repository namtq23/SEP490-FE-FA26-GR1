import { ArrowRight, Scale } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format';
import type { Currency, Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRuleLookup } from '@/features/rules/hooks/use-rule-lookup';
import { useSheetRules } from '@/features/rules/hooks/use-sheet-rules';
import { RULE_KIND_LABELS } from '@/features/rules/services/rule.types';
import type { SheetRuleMatch } from '@/features/rules/services/sheet-rules.types';
import { ruleEffect } from '@/features/rules/utils/rule-effect';
import { ConditionsText } from '@/features/rules/components/shared/ConditionsText';
import { ruleValueText, validityText } from '@/features/rules/utils/rule-format';

interface SheetRulesPaneProps {
  sheetId: Id;
  currency: Currency;
  segments: { id: Id; name: string }[];
  /**
   * Ô đang chọn trên ma trận: phân khúc + giá chung và giá offer để tính "Ảnh hưởng". Chọn giá nào
   * làm nền để bán là việc của màn Báo giá (spec §7.2) — ở đây hiện cả hai để BBK so sánh.
   */
  active: { segmentId?: Id; label?: string; commonPrice: number | null; offerPrice: number | null };
}

type Scope = 'cell' | 'all';

const affects = (m: SheetRuleMatch, segmentId: Id | undefined) =>
  !segmentId || m.segmentIds.length === 0 || m.segmentIds.includes(segmentId);

/** Tab "Quy tắc" ở chi tiết Bảng giá (spec quy-tac-gia §7.2): riêng KS trước, áp chung sau; chỉ xem. */
export function SheetRulesPane({ sheetId, currency, segments, active }: SheetRulesPaneProps) {
  const [scope, setScope] = useState<Scope>('cell');
  const query = useSheetRules(sheetId);
  const { name } = useRuleLookup();
  const { can } = usePermissions();
  const segmentName = (id: Id) => segments.find((s) => s.id === id)?.name ?? id;

  if (query.isError)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được quy tắc giá"
        detail={query.error.message}
        action={
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (query.isLoading || !query.data) return <p className="text-caption text-ink-3">Đang tải quy tắc…</p>;

  const all = query.data.rules;
  const shown = scope === 'cell' ? all.filter((m) => affects(m, active.segmentId)) : all;
  const groups = [
    { key: 'supplier', title: 'Riêng khách sạn này', items: shown.filter((m) => m.source === 'supplier') },
    { key: 'general', title: 'Áp chung', items: shown.filter((m) => m.source === 'general') },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-caption text-ink-3">
          {scope === 'cell' && active.label ? `Ô đang chọn: ${active.label}` : 'Mọi ô của bảng giá'}
        </span>
        <div
          className="flex rounded-md border border-rule p-0.5"
          role="group"
          aria-label="Phạm vi xem quy tắc"
        >
          {(['cell', 'all'] as const).map((s) => (
            <Button
              key={s}
              size="xs"
              variant={scope === s ? 'secondary' : 'ghost'}
              aria-pressed={scope === s}
              onClick={() => setScope(s)}
            >
              {s === 'cell' ? 'Ô đang chọn' : `Tất cả (${all.length})`}
            </Button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="Chưa có quy tắc nào áp cho bảng giá này"
          description={
            scope === 'cell' && all.length > 0
              ? 'Chọn "Tất cả" để xem quy tắc của phân khúc khác.'
              : undefined
          }
        />
      ) : (
        groups.map((g) => (
          <section key={g.key} className="flex flex-col gap-2" aria-label={g.title}>
            <h3 className="text-caption font-semibold tracking-wide text-ink-3 uppercase">{g.title}</h3>
            {g.items.map((m) => (
              <RuleCard
                key={m.rule.id}
                match={m}
                currency={currency}
                prices={{ common: active.commonPrice, offer: active.offerPrice }}
                showEffect={scope === 'cell' && affects(m, active.segmentId)}
                conditionText={
                  m.pendingConditions.length ? (
                    <ConditionsText conditions={m.pendingConditions} name={name} />
                  ) : null
                }
                segmentText={
                  m.segmentIds.length && m.segmentIds.length < query.data.segmentIds.length
                    ? m.segmentIds.map(segmentName).join(', ')
                    : null
                }
              />
            ))}
          </section>
        ))
      )}

      {can('rules.edit') && (
        <Link
          to="/rules"
          className="ml-auto inline-flex items-center gap-1 text-caption text-primary-ink hover:underline"
        >
          Quản lý quy tắc <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

interface RuleCardProps {
  match: SheetRuleMatch;
  currency: Currency;
  prices: { common: number | null; offer: number | null };
  showEffect: boolean;
  conditionText: ReactNode;
  segmentText: string | null;
}

function RuleCard({ match, currency, prices, showEffect, conditionText, segmentText }: RuleCardProps) {
  const { rule } = match;
  // Quy tắc của BBK luôn cộng dồn với ưu đãi riêng của khách sạn (spec §9.7) nên luôn có dòng ảnh hưởng.
  const effects = showEffect
    ? (
        [
          ['Giá chung', prices.common],
          ['Giá offer', prices.offer],
        ] as const
      ).flatMap(([label, price]) => {
        const e = ruleEffect(rule, price, currency);
        return e ? [{ label, ...e }] : [];
      })
    : [];
  const documentRef = 'documentRef' in rule ? rule.documentRef : undefined;
  return (
    <article className="rounded-xl border border-rule bg-sheet p-3 shadow-card" aria-label={rule.name}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-caption text-ink-3">
            {RULE_KIND_LABELS[rule.kind]} · <span className="font-mono">{rule.code}</span>
          </p>
          <p className="text-body font-semibold text-ink">{rule.name}</p>
        </div>
        <span className="num shrink-0 font-semibold whitespace-nowrap text-ink">{ruleValueText(rule)}</span>
      </div>
      <dl className="mt-1 grid gap-0.5 text-caption text-ink-2">
        {conditionText && <Row label="Khi">{conditionText}</Row>}
        {segmentText && <Row label="Phân khúc">{segmentText}</Row>}
        <Row label="Hiệu lực">{validityText(rule)}</Row>
        {documentRef && <Row label="Căn cứ">{documentRef}</Row>}
      </dl>
      {effects.length > 0 && (
        <dl className="mt-2 grid gap-0.5 text-caption">
          {effects.map((e) => (
            <div key={e.label} className="flex flex-wrap items-center gap-1">
              <dt className="text-ink-3">Ảnh hưởng · {e.label}:</dt>
              <dd className="flex items-center gap-1">
                <span className="num text-ink-3 line-through">{formatMoney(e.before, currency)}</span>
                <ArrowRight aria-label="thành" className="inline size-3" />
                <span className="num font-semibold text-primary-ink">{formatMoney(e.after, currency)}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-1">
      <dt className="shrink-0 text-ink-3">{label}:</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
