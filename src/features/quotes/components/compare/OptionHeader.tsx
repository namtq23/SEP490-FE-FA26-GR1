import { Check, PencilLine, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { OptionCode } from '../../services/quotation.types';
import { OPTION_NAME_MAX } from '../../utils/option-ops';
import type { OptionTotals } from '../../utils/pricing.types';

interface OptionHeaderProps {
  option: OptionTotals;
  /** Tên Sale đã đặt (không gồm tên tự động). */
  ownName?: string;
  selected: boolean;
  editable: boolean;
  onSelect: (code: OptionCode) => void;
  onRename: (code: OptionCode, name: string) => void;
  onRemove: (code: OptionCode) => void;
}

/** Đầu cột phương án: chữ cái + tên (sửa tại chỗ) · chọn vào tổng · xoá (B/C). */
export function OptionHeader({ option: o, ownName, selected, editable, ...props }: OptionHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(ownName ?? '');
  const [confirm, setConfirm] = useState(false);
  const commit = () => {
    setEditing(false);
    if (draft.trim() !== (ownName ?? '')) props.onRename(o.code, draft);
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <span className="hotel-option-letter" data-selected={selected ? '' : undefined} aria-hidden>
          {o.code}
        </span>
        {editing ? (
          <Input
            autoFocus
            value={draft}
            maxLength={OPTION_NAME_MAX}
            aria-label={`Tên phương án ${o.code}`}
            placeholder="vd 4★ trung tâm"
            className="h-7 text-table"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setDraft(ownName ?? '');
                setEditing(false);
              }
            }}
          />
        ) : (
          <span className="min-w-0 truncate text-body font-semibold text-ink" title={o.name}>
            {o.name ?? `Phương án ${o.code}`}
          </span>
        )}
        {editable && !editing && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Đặt tên phương án ${o.code}`}
            onClick={() => {
              setDraft(ownName ?? '');
              setEditing(true);
            }}
          >
            <PencilLine aria-hidden />
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-caption">
        {selected ? (
          <span className="inline-flex items-center gap-1 font-semibold text-primary-ink">
            <Check aria-hidden className="size-3.5" /> Đang chọn vào tổng
          </span>
        ) : (
          <Button
            variant="outline"
            size="xs"
            disabled={!editable || !o.complete}
            onClick={() => props.onSelect(o.code)}
          >
            Chọn vào tổng
          </Button>
        )}
        {editable && o.code !== 'A' && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={`Xoá phương án ${o.code}`}
            onClick={() => setConfirm(true)}
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>
      {!o.valid && (
        <p className="flex items-center gap-1 text-caption text-gold-ink">
          <TriangleAlert aria-hidden className="size-3.5 text-gold" />
          {!o.complete
            ? `Thiếu KS Ngày ${o.missingDays.join(', ')}`
            : o.code === 'A'
              ? 'Chưa có dịch vụ'
              : 'Chưa có dòng riêng — giống A'}
        </p>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Xoá phương án ${o.code}?`}
        description="Các dòng riêng của phương án này bị xoá; dòng dùng chung giữ nguyên."
        confirmLabel="Xoá phương án"
        destructive
        onConfirm={() => {
          setConfirm(false);
          props.onRemove(o.code);
        }}
      />
    </div>
  );
}
