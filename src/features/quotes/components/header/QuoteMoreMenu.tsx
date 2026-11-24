import { Ban, Copy, Ellipsis, History, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router';
import { STATUS_MAP } from '@/components/common/StatusBadge/status-map';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQuotationRevisions } from '../../hooks/use-quotes';
import type { Quotation } from '../../services/quotation.types';
import { formatLocalDate } from '../../utils/local-date';
import { formatQuoteCode } from '../../utils/revision';

interface QuoteMoreMenuProps {
  quote: Quotation;
  onDuplicate?: () => void;
  onCancel?: () => void;
  /** UC-D01: mở lại báo giá Hoàn tất về Chờ feedback (lý do bắt buộc ở hộp thoại gọi nơi dùng). */
  onReopenStage?: () => void;
}

/** Menu ⋯ ở đầu trang: Nhân bản · Huỷ báo giá · Mở lại chờ feedback · "Các bản" (chỉ đọc). */
export function QuoteMoreMenu({ quote, onDuplicate, onCancel, onReopenStage }: QuoteMoreMenuProps) {
  const navigate = useNavigate();
  const { data: revisions = [] } = useQuotationRevisions(quote.id);
  const others = revisions.length > 1 ? revisions : [];
  if (!onDuplicate && !onCancel && !onReopenStage && others.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Thao tác khác">
          <Ellipsis aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {onDuplicate && (
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy aria-hidden /> Nhân bản
          </DropdownMenuItem>
        )}
        {others.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <History aria-hidden /> Các bản ({others.length})
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-64">
              {others.map((r) => (
                <DropdownMenuItem
                  key={r.id}
                  disabled={r.id === quote.id}
                  onSelect={() => navigate(`/quotes/${r.id}`)}
                >
                  <span className="font-mono text-mono">{formatQuoteCode(r.code, r.revision)}</span>
                  <span className="ml-auto text-caption text-ink-3">
                    {STATUS_MAP.quotation[r.status].label}
                    {r.sentAt ? ` ${formatLocalDate(r.sentAt).slice(0, 5)}` : ''}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        {onReopenStage && (
          <DropdownMenuItem onSelect={onReopenStage}>
            <RotateCcw aria-hidden /> Mở lại chờ feedback
          </DropdownMenuItem>
        )}
        {onCancel && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onCancel}>
              <Ban aria-hidden /> Huỷ báo giá
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
