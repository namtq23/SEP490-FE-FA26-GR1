import { useDraggable } from '@dnd-kit/core';
import { PencilLine, TriangleAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { MoneyText } from '@/components/common/MoneyText';
import { RowMenu } from '@/components/common/RowMenu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDate, formatPercent } from '@/lib/format';
import { countryName } from '@/lib/places';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useReopenQuotation } from '../../hooks/use-quotes';
import type { QuotationRow } from '../../services/quotation.service';
import { formatMarginPct } from '../../utils/margin-format';
import { revisionLabel } from '../../utils/revision';

interface QuoteBoardCardProps {
  row: QuotationRow;
  floorPct: number | null;
  showOwner: boolean;
  /** Bản xem trước nổi theo con trỏ (DragOverlay) — tĩnh, không gắn kéo-thả/menu. */
  dragOverlay?: boolean;
}

/** Thẻ báo giá trên "Bảng tiến trình" — chỉ dữ liệu thật, không badge trạng thái riêng (đã có ở cột). */
export function QuoteBoardCard({ row, floorPct, showOwner, dragOverlay }: QuoteBoardCardProps) {
  const navigate = useNavigate();
  const { can, user } = usePermissions();
  const reopen = useReopenQuotation();
  const q = row.quote;
  // Kéo đổi trạng thái trên bảng: chỉ báo giá mình tạo. Báo giá được chia sẻ thao tác trong trang chi tiết.
  const canDrag = can('quotes.edit') && !!user && q.ownerId === user.id;
  const canReopen = !dragOverlay && canDrag && (q.status === 'sent' || q.status === 'under_review');
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: q.id,
    disabled: !canDrag || dragOverlay,
  });
  const below = floorPct !== null && row.pricePerPaxUsd > 0 && row.marginPct < floorPct;

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/quotes/${q.id}`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="font-medium text-ink underline-offset-2 hover:underline focus-visible:underline"
        >
          {q.tourName}
        </Link>
        {canReopen && (
          <span onPointerDown={(e) => e.stopPropagation()}>
            <RowMenu
              label={`Thao tác với ${q.code}`}
              size="icon-xs"
              items={[
                {
                  key: 'reopen',
                  label: 'Mở lại chỉnh sửa',
                  icon: PencilLine,
                  onSelect: () =>
                    reopen.mutate(q.id, { onSuccess: (next) => navigate(`/quotes/${next.id}`) }),
                },
              ]}
            />
          </span>
        )}
      </div>
      <p className="text-caption text-ink-3">
        {q.partnerName}
        {q.partnerCountry && ` · ${countryName(q.partnerCountry)}`}
        {` · ${q.code}`}
        {q.revision > 0 && ` · ${revisionLabel(q.revision)}`}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 border-t border-rule/70 pt-2 text-caption text-ink-3">
        <span className="num">{formatDate(q.departureDate)}</span>
        <span className="num">
          {q.pax}
          {q.groupFoc > 0 && ` + ${q.groupFoc} FOC`} khách
        </span>
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <MoneyText value={row.pricePerPaxUsd} currency="USD" hideSymbol className="text-body" />
        {below ? (
          <span className="num inline-flex items-center gap-1 text-caption text-gold-ink">
            <TriangleAlert aria-hidden className="size-3.5 text-gold" strokeWidth={1.75} />
            {formatMarginPct(row.marginPct, floorPct)}
          </span>
        ) : (
          <span className="num text-caption text-ink-3">{formatPercent(row.marginPct)}</span>
        )}
      </div>
      {showOwner && <p className="mt-1.5 text-caption text-ink-3">{row.ownerName}</p>}
    </>
  );

  if (dragOverlay) {
    return <div className="w-72 rounded-xl border border-ink-3/30 bg-sheet p-3 shadow-lg">{body}</div>;
  }

  const card = (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      tabIndex={canDrag ? 0 : undefined}
      className={cn(
        'group relative rounded-xl border border-rule bg-sheet p-3 shadow-sm transition-shadow',
        canDrag && 'cursor-grab touch-none hover:border-ink-3/40 hover:shadow-md active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}
    >
      {body}
    </div>
  );

  if (canDrag) return card;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent>Không có quyền kéo báo giá này</TooltipContent>
    </Tooltip>
  );
}
