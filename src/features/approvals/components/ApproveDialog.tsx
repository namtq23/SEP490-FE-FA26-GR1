import { useState } from 'react';
import { DatePicker } from '@/components/common/DatePicker';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { formatDateRange } from '@/lib/format';
import type { ISODate } from '@/types/common';
import type { ApproveInput } from '../services/approval.service';
import { checkEffectiveRange } from '../utils/review';

interface ApproveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** HĐ ∩ mùa. */
  bounds: { from: ISODate; to: ISODate };
  title: string;
  cellCount: number;
  busy: boolean;
  onConfirm: (input: ApproveInput) => void;
}

/** Hộp thoại duyệt: hiệu lực từ–đến (mặc định HĐ ∩ mùa, chỉ sửa trong khoảng đó) + ghi chú tuỳ chọn. */
export function ApproveDialog(p: ApproveDialogProps) {
  const [from, setFrom] = useState(p.bounds.from);
  const [to, setTo] = useState(p.bounds.to);
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);
  const check = checkEffectiveRange(from, to, p.bounds);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-section">Duyệt bảng giá</DialogTitle>
          <DialogDescription>
            {p.title} · {p.cellCount} ô sẽ vào Kho giá. Hiệu lực trong khoảng HĐ ∩ mùa{' '}
            {formatDateRange(p.bounds.from, p.bounds.to)}.
          </DialogDescription>
        </DialogHeader>
        <form
          id="approve-form"
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (check.ok)
              p.onConfirm({ effectiveFrom: from, effectiveTo: to, note: note.trim() || undefined });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="eff-from" className="text-table font-medium text-ink">
                Hiệu lực từ
              </label>
              <DatePicker
                id="eff-from"
                value={from}
                min={p.bounds.from}
                max={p.bounds.to}
                onChange={setFrom}
                invalid={touched && !check.ok}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="eff-to" className="text-table font-medium text-ink">
                Đến
              </label>
              <DatePicker
                id="eff-to"
                value={to}
                min={p.bounds.from}
                max={p.bounds.to}
                onChange={setTo}
                invalid={touched && !check.ok}
                describedBy="eff-error"
              />
            </div>
          </div>
          {!check.ok && (touched || from !== p.bounds.from || to !== p.bounds.to) && (
            <p id="eff-error" className="text-caption text-danger">
              {check.message}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="approve-note" className="text-table font-medium text-ink">
              Ghi chú <span className="font-normal text-ink-3">(tuỳ chọn)</span>
            </label>
            <Textarea
              id="approve-note"
              value={note}
              maxLength={500}
              placeholder="vd Khớp HĐ trang 3"
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => p.onOpenChange(false)}>
            Huỷ
          </Button>
          <Button type="submit" form="approve-form" disabled={p.busy}>
            Duyệt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
