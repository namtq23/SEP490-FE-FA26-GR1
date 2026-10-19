import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import type { Currency } from '@/types/common';
import type { PriceCellPatch } from '../../services/price-sheet.types';
import { countDiff, sortDiffRows, type DiffRow } from '../../utils/sheet-diff';
import { DiffChips } from './DiffChips';
import { DiffTable } from './DiffTable';

export interface DiffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Dòng phụ dưới tiêu đề (mono), vd "Furama-ThuDong2026.xlsx · 50 dòng". */
  subtitle?: string;
  rows: DiffRow[];
  currency: Currency;
  /** Nhãn cột dịch vụ, vd "Hạng phòng", "Tuyến". */
  serviceLabel: string;
  /** So sánh phiên bản: chỉ đọc, không có ô chọn. */
  readOnly?: boolean;
  /** Nhãn cột cũ/mới khi so sánh phiên bản, vd "v1", "v2". */
  oldLabel?: string;
  newLabel?: string;
  onApply?: (patches: PriceCellPatch[]) => void;
  busy?: boolean;
}

/**
 * Hộp thoại diff (EXPERIENCE › DiffDialog — nơi duy nhất quy định diff): mặc định chỉ hiện dòng thay đổi
 * + lỗi; dòng lỗi lên đầu, không áp được; mỗi dòng đổi có ô chọn (mặc định chọn); "Áp dụng n thay đổi".
 */
export function DiffDialog(p: DiffDialogProps) {
  const sorted = useMemo(() => sortDiffRows(p.rows), [p.rows]);
  const counts = countDiff(p.rows);
  const [showUnchanged, setShowUnchanged] = useState(false);
  const applicable = useMemo(
    () => new Set(sorted.flatMap((r, i) => (r.status === 'changed' || r.status === 'new' ? [i] : []))),
    [sorted],
  );
  const [selected, setSelected] = useState<Set<number>>(() => applicable);
  const visible = sorted
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => showUnchanged || row.status !== 'unchanged');
  const chosen = [...selected].filter((i) => applicable.has(i));

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 p-0 sm:max-w-[880px]">
        <DialogHeader className="border-b border-rule px-6 pt-5 pb-4">
          <DialogTitle className="font-serif text-section">{p.title}</DialogTitle>
          <DialogDescription className="font-mono">{p.subtitle ?? `${p.rows.length} dòng`}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-3 border-b border-rule bg-sheet-2 px-6 py-2.5">
          <DiffChips counts={counts} />
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="diff-show-unchanged" className="text-caption text-ink-2">
              Hiện dòng không đổi
            </label>
            <Switch id="diff-show-unchanged" checked={showUnchanged} onCheckedChange={setShowUnchanged} />
          </div>
        </div>
        <DiffTable
          rows={visible}
          currency={p.currency}
          serviceLabel={p.serviceLabel}
          readOnly={p.readOnly}
          oldLabel={p.oldLabel}
          newLabel={p.newLabel}
          selected={selected}
          applicable={applicable}
          onToggle={(i, on) =>
            setSelected((s) => {
              const next = new Set(s);
              if (on) next.add(i);
              else next.delete(i);
              return next;
            })
          }
          onToggleAll={(on) => setSelected(on ? new Set(applicable) : new Set())}
        />
        <DialogFooter className="items-center border-t border-rule px-6 py-4 sm:justify-between">
          <p className="text-caption text-ink-3">
            {p.readOnly
              ? 'So sánh chỉ đọc — không thay đổi bảng giá.'
              : counts.error
                ? 'Dòng lỗi không áp được; các dòng còn lại vẫn áp. Có thể hoàn tác sau khi áp.'
                : 'Có thể hoàn tác sau khi áp.'}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => p.onOpenChange(false)}>
              {p.readOnly ? 'Đóng' : 'Huỷ'}
            </Button>
            {!p.readOnly && (
              <Button
                disabled={chosen.length === 0 || p.busy}
                onClick={() => p.onApply?.(chosen.map((i) => sorted[i].patch!).filter(Boolean))}
              >
                Áp dụng {chosen.length} thay đổi
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
