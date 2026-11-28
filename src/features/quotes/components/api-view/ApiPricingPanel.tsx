import { useMemo, useState } from 'react';
import { BadgePercent, CalendarDays, RefreshCw } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { usePricingCalendar } from '../../hooks/use-quotation-pricing';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { QuotationPricing } from '../../services/quotation-pricing.api';
import { ApiChildRates } from './ApiChildRates';
import { ApiPaxTiers } from './ApiPaxTiers';
import { ApiPriceAdvice } from './ApiPriceAdvice';
import type { QuotationCommand } from '../../services/quotation-workspace.api';

const KIND_LABEL: Record<string, string> = {
  SURCHARGE: 'Phụ thu',
  DISCOUNT: 'Giảm giá',
  FOC: 'FOC',
  MARKUP: 'Markup',
};

interface Props {
  quotationId: string;
  detail: BackendQuotationDetail;
  startDate: string;
  pricing: QuotationPricing | undefined;
  editable: boolean;
  pending: boolean;
  run: (command: QuotationCommand) => void;
  toggle: (ruleId: number, enabled: boolean, name: string) => void;
}

/**
 * Giá theo quy tắc của báo giá thật: lệch quy tắc + "Áp lại", cảnh báo (sàn lãi…), danh sách quy tắc
 * đã áp (bật/tắt cho cả báo giá) và lịch giá ±7 ngày. Mọi số do BE tính (GET /pricing).
 */
export function ApiPricingPanel({
  quotationId,
  detail,
  startDate,
  pricing,
  editable,
  pending,
  run,
  toggle,
}: Props) {
  const money = (n: number) =>
    n.toLocaleString('vi-VN', { maximumFractionDigits: pricing?.currencyCode === 'VND' ? 0 : 2 });
  const [showCalendar, setShowCalendar] = useState(false);
  const dates = useMemo(
    () => (showCalendar ? Array.from({ length: 15 }, (_, i) => addDays(startDate, i - 7)) : null),
    [showCalendar, startDate],
  );
  const calendar = usePricingCalendar(quotationId, dates);
  if (!pricing) return null;
  const changedLines = new Set(pricing.drift.map((d) => d.itemId)).size;
  const warnings = pricing.warnings.filter((w) => w.code !== 'RULE_DRIFT');
  const t = pricing.totals;
  const included = pricing.items.filter((i) => i.included);
  const current = calendar.data?.days.find((d) => d.startDate === startDate)?.pricePerPerson;

  return (
    <section aria-label="Giá theo quy tắc" className="flex flex-col gap-2">
      {changedLines > 0 && (
        <Banner
          variant="warning"
          title="Quy tắc giá đã thay đổi"
          detail={`${changedLines} dòng khác với quy tắc hiện tại. Áp lại để cập nhật giá vốn và giá bán (giữ các quy tắc đã bỏ áp).`}
          action={
            editable && (
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run({ kind: 'reprice' })}>
                <RefreshCw aria-hidden className="size-3.5" /> Áp lại quy tắc
              </Button>
            )
          }
        />
      )}
      {warnings.map((w, i) => (
        <Banner
          key={`${w.code}-${w.itemId ?? ''}-${i}`}
          compact
          variant="warning"
          title={w.message}
          detail={
            w.code === 'BELOW_MARGIN_FLOOR' && w.data?.gapPerPerson
              ? `Cần thêm ${money(w.data.gapPerPerson)} ${pricing.currencyCode}/khách để đạt sàn.`
              : undefined
          }
        />
      ))}
      <div className="rounded-md border border-rule p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-body font-semibold">
            <BadgePercent aria-hidden className="mr-1 inline size-4" /> Quy tắc giá đã áp
          </p>
          <p className="text-caption text-ink-3">
            Giá vốn gốc {money(t.baseCostAmount)} · điều chỉnh {t.adjustmentAmount >= 0 ? '+' : ''}
            {money(t.adjustmentAmount)} · giá vốn {money(t.totalCostAmount)} {pricing.currencyCode}
          </p>
        </div>
        {pricing.rules.length === 0 ? (
          <p className="mt-2 text-caption text-ink-3">Chưa có quy tắc nào khớp các dịch vụ đang chọn.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {pricing.rules.map((r) => (
              <li key={r.ruleId} className="flex items-center gap-2 text-caption">
                <Checkbox
                  checked={r.state === 'ON' ? true : r.state === 'OFF' ? false : 'indeterminate'}
                  disabled={!editable || pending}
                  onCheckedChange={(v) => toggle(r.ruleId, v === true, r.ruleName)}
                  aria-label={`${r.state === 'OFF' ? 'Áp lại' : 'Bỏ áp'} quy tắc ${r.ruleName}`}
                />
                <span className={r.state === 'OFF' ? 'text-ink-3 line-through' : undefined}>
                  {KIND_LABEL[r.kind] ?? r.kind} · {r.ruleName}
                </span>
                <span className="text-ink-3">
                  {r.itemIds.length} dòng
                  {r.totalDelta !== 0 && ` · ${r.totalDelta > 0 ? '+' : ''}${money(r.totalDelta)}`}
                  {r.state === 'PARTIAL' && ' · bỏ áp một phần'}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 border-t border-rule pt-2">
          <Button size="sm" variant="ghost" onClick={() => setShowCalendar(!showCalendar)}>
            <CalendarDays aria-hidden className="size-3.5" />
            {showCalendar ? 'Ẩn lịch giá' : 'Lịch giá ±7 ngày khởi hành'}
          </Button>
          {showCalendar && (
            <div className="mt-2 grid grid-cols-5 gap-1 sm:grid-cols-8 lg:grid-cols-15">
              {calendar.isLoading && <p className="col-span-full text-caption text-ink-3">Đang tính…</p>}
              {calendar.data?.days.map((d) => {
                const diff = current === undefined ? 0 : d.pricePerPerson - current;
                return (
                  <div
                    key={d.startDate}
                    className="rounded-sm border border-rule px-1.5 py-1 text-center text-caption"
                    data-current={d.startDate === startDate ? '' : undefined}
                    title={`Lãi gộp ${d.marginPct.toLocaleString('vi-VN')}%`}
                  >
                    <div className={d.startDate === startDate ? 'font-semibold' : 'text-ink-3'}>
                      {formatDate(d.startDate).slice(0, 5)}
                    </div>
                    <div className="num">{money(d.pricePerPerson)}</div>
                    {diff !== 0 && (
                      <div className={diff < 0 ? 'text-success' : 'text-gold-ink'}>
                        {diff > 0 ? '+' : ''}
                        {money(diff)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <ApiChildRates detail={detail} money={money} />
        <ApiPaxTiers
          quotationId={quotationId}
          detail={detail}
          editable={editable}
          pending={pending}
          run={run}
        />
        <ApiPriceAdvice
          quotationId={quotationId}
          detail={detail}
          currency={pricing.currencyCode}
          money={money}
          editable={editable}
          pending={pending}
          run={run}
          includedCount={included.length}
          adjustableCount={included.filter((i) => i.markup.source === 'QUOTATION').length}
        />
      </div>
    </section>
  );
}
