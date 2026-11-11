import { CircleOff, Eye, Pencil, Power, Trash2 } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MarkupRangeBar } from '@/components/common/charts';
import { Button } from '@/components/ui/button';
import type { MarketSegment } from '../../services/catalog.types';

interface SegmentCardProps {
  segment: MarketSegment;
  usage: { sheets: number; quotes: number };
  canEdit: boolean;
  canViewRates: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onViewRates: () => void;
}

/** Thẻ phân khúc (S25): mã mono + tên serif, mã nước, khoảng markup gợi ý, số bảng giá/báo giá đang dùng. */
export function SegmentCard({
  segment: s,
  usage,
  canEdit,
  canViewRates,
  onEdit,
  onToggle,
  onDelete,
  onViewRates,
}: SegmentCardProps) {
  const inUse = usage.sheets + usage.quotes;
  const mid = Math.round((s.markupMinPct + s.markupMaxPct) / 2);
  const reason =
    usage.sheets > 0
      ? `Đang dùng bởi ${usage.sheets} bảng giá — tắt phân khúc nếu không dùng nữa`
      : usage.quotes > 0
        ? `Đang dùng bởi ${usage.quotes} báo giá — tắt phân khúc nếu không dùng nữa`
        : undefined;
  return (
    <article
      className="flex flex-col gap-3 rounded-xl border border-rule bg-sheet p-5 shadow-card data-[disabled]:bg-paper"
      data-disabled={s.disabled ? '' : undefined}
      aria-label={`Phân khúc ${s.name}`}
    >
      <header className="flex items-start gap-2">
        <span className="rounded-sm border border-rule-strong bg-sheet-2 px-1.5 py-0.5 font-mono text-mono text-ink-2">
          {s.code}
        </span>
        <h2 className="min-w-0 flex-1 font-serif text-section text-ink">{s.name}</h2>
        {s.disabled && <StatusBadge entity="segment" status="disabled" />}
        <RowMenu
          label={`Thao tác cho phân khúc ${s.name}`}
          items={[
            { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: onEdit, hidden: !canEdit },
            {
              key: 'rates',
              label: 'Xem giá dùng phân khúc',
              icon: Eye,
              onSelect: onViewRates,
              hidden: !canViewRates,
            },
            {
              key: 'toggle',
              label: s.disabled ? 'Bật lại phân khúc' : 'Tắt phân khúc',
              icon: s.disabled ? Power : CircleOff,
              onSelect: onToggle,
              hidden: !canEdit,
            },
            {
              key: 'delete',
              label: 'Xoá',
              icon: Trash2,
              destructive: true,
              separatorBefore: true,
              onSelect: onDelete,
              hidden: !canEdit,
              disabledReason: reason,
            },
          ]}
        />
      </header>
      <ul className="flex flex-wrap gap-1.5" aria-label="Quốc gia">
        {s.countries.map((c) => (
          <li key={c} className="rounded-sm bg-sheet-2 px-1.5 py-0.5 font-mono text-mono text-ink-2">
            {c}
          </li>
        ))}
      </ul>
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-table">
          <span className="text-ink-2">
            Markup gợi ý: {s.markupMinPct}–{s.markupMaxPct}%, mặc định {mid}%
          </span>
          <span className="num font-semibold text-primary-ink">{mid}%</span>
        </div>
        <MarkupRangeBar min={s.markupMinPct} max={s.markupMaxPct} />
      </div>
      {s.surchargeNote && <p className="text-caption text-ink-3">Phụ thu: {s.surchargeNote}</p>}
      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-rule pt-3 text-table text-ink-2">
        <span>
          {inUse > 0
            ? `Dùng ở ${usage.sheets} bảng giá · ${usage.quotes} báo giá`
            : 'Chưa dùng ở bảng giá hay báo giá nào'}
        </span>
        {canEdit && (
          <Button variant="link" size="sm" onClick={onEdit} aria-label={`Sửa phân khúc ${s.name}`}>
            Sửa
          </Button>
        )}
      </footer>
    </article>
  );
}
