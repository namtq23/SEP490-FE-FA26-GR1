import { Pencil, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import type { RuleLookup } from '../../hooks/use-rule-lookup';
import { RULE_KIND_LABELS, type SharedRule } from '../../services/rule.types';
import { ruleValueText, serviceTypesText, validityText } from '../../utils/rule-format';
import { ConditionsText } from './ConditionsText';
import { DecisionPanel } from './DecisionPanel';
import { SharedExampleTable } from './SharedExampleTable';
import { SharedRuleBanner } from './SharedRuleBanner';

interface SharedRuleDetailProps {
  rule: SharedRule;
  lookup: RuleLookup;
  userName: (id: string) => string;
  proposerTitle: string;
  isActiveFloor: boolean;
  canApprove: boolean;
  /** Quản lý (người đề xuất): sửa nháp, gửi duyệt, nhân bản khi bị từ chối. */
  canPropose: boolean;
  onEdit: () => void;
  onPropose: () => void;
  onDuplicate: () => void;
  busy: boolean;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-3 py-1.5 text-table">
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

/** Cột phải màn Quy tắc dùng chung (S22): định nghĩa, banner trạng thái, ví dụ trước/sau, thao tác theo vai trò. */
export function SharedRuleDetail(p: SharedRuleDetailProps) {
  const { rule } = p;
  return (
    <article className="flex min-h-0 flex-col" aria-label={rule.name}>
      <div className="grid gap-4 overflow-y-auto px-6 py-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <span className="font-mono text-mono text-ink-3">{rule.code}</span>
              <StatusBadge entity="sharedRule" status={rule.status} />
            </div>
            <h2 className="font-serif text-title text-ink">{rule.name}</h2>
            <p className="mt-1 text-caption text-ink-3">
              Đề xuất bởi {p.userName(rule.proposedBy)} · {p.proposerTitle}
              {rule.proposedAt && <> · {formatDateTime(rule.proposedAt)}</>}
            </p>
          </div>
          {p.canPropose && rule.status === 'draft' && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={p.onEdit} disabled={p.busy}>
                <Pencil aria-hidden /> Sửa
              </Button>
              <Button onClick={p.onPropose} disabled={p.busy}>
                <Send aria-hidden /> Gửi Tổng quản duyệt
              </Button>
            </div>
          )}
        </header>
        <SharedRuleBanner
          rule={rule}
          userName={p.userName}
          isActiveFloor={p.isActiveFloor}
          onDuplicate={p.canPropose ? p.onDuplicate : undefined}
          duplicating={p.busy}
        />
        <dl className="rounded-md border border-rule bg-sheet-2 px-4 py-2">
          <Row label="Loại">{RULE_KIND_LABELS[rule.kind]}</Row>
          <Row label="Giá trị">
            <span className="font-semibold">{ruleValueText(rule)}</span>
            {rule.kind === 'margin_floor'
              ? ' lãi gộp / doanh thu'
              : rule.value.mode === 'percent'
                ? ' trên giá vốn'
                : ' mỗi đơn vị'}
          </Row>
          <Row label="Áp lên">{serviceTypesText(rule.serviceTypes)}</Row>
          <Row label="Điều kiện">
            <ConditionsText conditions={rule.conditions} name={p.lookup.name} />
          </Row>
          <Row label="Hiệu lực">
            <span className="num">{validityText(rule)}</span>
          </Row>
          {rule.note && <Row label="Ghi chú">{rule.note}</Row>}
        </dl>
        <section className="grid gap-2" aria-label="Ví dụ trước và sau">
          <h3 className="font-serif text-section text-ink">Ví dụ trước / sau</h3>
          <SharedExampleTable rule={rule} lookup={p.lookup} />
        </section>
      </div>
      {p.canApprove && rule.status === 'pending' && <DecisionPanel key={rule.id} rule={rule} />}
    </article>
  );
}
