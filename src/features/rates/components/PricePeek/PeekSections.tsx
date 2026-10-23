import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateRange, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ISODate } from '@/types/common';
import { ContactChannels } from '@/features/suppliers/components/profile/ContactChannels';
import { contractKindLabel } from '@/features/suppliers/services/contract.types';
import type { SupplierProfile } from '@/features/suppliers/services/supplier-view.types';
import { orderContacts } from '@/features/suppliers/utils/profile-views';
import { RULE_KIND_LABELS } from '@/features/rules/services/rule.types';
import { useContractKinds } from '@/features/settings/hooks/use-catalog';
import { describeCondition, type CatalogName, ruleValueText } from '@/features/rules/utils/rule-format';
import type { PeekRule } from '../../utils/price-peek';

export function PeekSection({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2 border-t border-rule px-5 py-4 first:border-t-0">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-sans text-label text-ink-3 uppercase">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** HĐ của NCC: HĐ của bảng giá đang xem đứng đầu, kèm trạng thái theo hôm nay. */
export function PeekContracts({ profile, currentCode }: { profile: SupplierProfile; currentCode?: string }) {
  const kinds = useContractKinds().data;
  const contracts = [...profile.contracts].sort(
    (a, b) =>
      Number(b.code === currentCode) - Number(a.code === currentCode) || b.validTo.localeCompare(a.validTo),
  );
  if (!contracts.length) return <p className="text-caption text-ink-3">Chưa có hợp đồng.</p>;
  return (
    <ul className="flex flex-col divide-y divide-rule">
      {contracts.slice(0, 3).map((c) => (
        <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-table">
          <span className={cn('font-mono text-caption', c.code === currentCode ? 'text-ink' : 'text-ink-2')}>
            {c.code}
          </span>
          <span className="text-ink-2">{contractKindLabel(kinds, c.kind)}</span>
          <span className="text-ink-2 tabular-nums">{formatDateRange(c.validFrom, c.validTo)}</span>
          <StatusBadge
            entity="contract"
            status={c.status}
            suffix={c.status === 'expiring' ? `· còn ${c.daysLeft} ngày` : undefined}
          />
          {c.code === currentCode && <span className="text-caption text-ink-3">bảng giá đang xem</span>}
        </li>
      ))}
    </ul>
  );
}

const SOURCE_LABELS: Record<PeekRule['rule']['source'], string> = {
  exception: 'Ngoại lệ NCC',
  shared: 'Dùng chung',
  rule: 'Quy tắc chung',
};

/** Quy tắc/ngoại lệ sẽ áp vào ngày dùng; điều kiện phụ thuộc báo giá ghi "tuỳ". */
export function PeekRules({
  rules,
  name,
  useDate,
}: {
  rules: PeekRule[];
  name: CatalogName;
  useDate: ISODate;
}) {
  if (!rules.length)
    return <p className="text-caption text-ink-3">Không có quy tắc nào áp vào {formatDate(useDate)}.</p>;
  return (
    <ul className="flex flex-col divide-y divide-rule">
      {rules.map(({ rule, pending }) => (
        <li key={rule.id} className="flex items-start justify-between gap-3 py-1.5">
          <span className="flex min-w-0 flex-col">
            <span className="text-table text-ink">{rule.name}</span>
            <span className="text-caption text-ink-3">
              {SOURCE_LABELS[rule.source]} · {RULE_KIND_LABELS[rule.kind]}
              {pending.length > 0 &&
                ` · tuỳ báo giá: ${pending.map((c) => describeCondition(c, name)).join('; ')}`}
            </span>
          </span>
          <span className="num shrink-0 text-table font-semibold text-ink">{ruleValueText(rule)}</span>
        </li>
      ))}
    </ul>
  );
}

export function PeekSurvey({ profile }: { profile: SupplierProfile }) {
  const s = profile.latestSurvey;
  if (!s || s.score === null) return <p className="text-caption text-ink-3">Chưa khảo sát lần nào.</p>;
  return (
    <div className="flex items-center gap-3">
      <span className="font-serif text-section text-ink tabular-nums">
        {formatNumber(s.score, 2)}
        <span className="ml-1 font-sans text-caption text-ink-3">/5</span>
      </span>
      {s.verdict && <StatusBadge entity="surveyVerdict" status={s.verdict} />}
      <span className="text-caption text-ink-3">{formatDate(s.date)}</span>
    </div>
  );
}

export function PeekContact({ profile }: { profile: SupplierProfile }) {
  const c = orderContacts(profile.supplier.contacts)[0];
  if (!c) return <p className="text-caption text-ink-3">Chưa có liên hệ.</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-table">
        <span className="font-semibold text-ink">{c.name}</span>
        <span className="text-ink-3">
          {[c.title, c.phone, c.email].filter(Boolean).map((x) => ` · ${x}`)}
        </span>
      </span>
      <ContactChannels contact={c} />
    </div>
  );
}
