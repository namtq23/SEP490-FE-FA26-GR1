import { CircleAlert, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PaxTier } from '../../services/quotation.types';
import {
  DEFAULT_FOC_PER_PAYING,
  DEFAULT_PAX_TIERS,
  MAX_PAX_TIERS,
  validateTiers,
} from '../../utils/pax-tiers';

interface PaxTierEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tiers: PaxTier[];
  focPerPaying: number;
  onSave: (tiers: PaxTier[], focPerPaying: number) => Promise<unknown>;
  /** Báo giá thật: FOC đoàn do máy chủ cố định (1/15), chỉ hiển thị. */
  focLocked?: boolean;
}

type Row = { min: string; max: string };
const toRows = (tiers: PaxTier[]): Row[] => tiers.map((t) => ({ min: String(t.min), max: String(t.max) }));
const toInt = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);

/** Sửa danh sách bậc (từ–đến) và chính sách FOC đoàn; lỗi hiện dưới bảng, không vô hiệu nút lưu. */
export function PaxTierEditor(props: PaxTierEditorProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">{props.open && <EditorForm {...props} />}</DialogContent>
    </Dialog>
  );
}

function EditorForm({ tiers, focPerPaying, onSave, onOpenChange, focLocked }: PaxTierEditorProps) {
  const [rows, setRows] = useState<Row[]>(toRows(tiers));
  const [foc, setFoc] = useState(String(focPerPaying));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: number, key: keyof Row, value: string) =>
    setRows((cur) => cur.map((r, i) => (i === k ? { ...r, [key]: value } : r)));

  const submit = async () => {
    const parsed = rows.map((r) => ({ min: toInt(r.min), max: toInt(r.max) }));
    const focN = toInt(foc);
    const err =
      validateTiers(parsed) ?? (focN >= 1 ? null : 'Chính sách FOC: số khách trả tiền là số nguyên ≥ 1');
    setError(err);
    if (err) return;
    setBusy(true);
    const ok = await onSave(parsed, focN);
    setBusy(false);
    if (ok) onOpenChange(false);
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Bậc số khách</DialogTitle>
        <DialogDescription>
          Mỗi bậc tính tại số khách trả tiền thấp nhất (“từ”). Phòng đôi, suất ăn, vé tính lại theo tổng
          người; xe đổi loại ghế theo Kho giá.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        {rows.map((r, k) => (
          <div key={k} className="flex items-center gap-2">
            <span className="w-14 text-caption text-ink-3">Bậc {k + 1}</span>
            <Input
              aria-label={`Bậc ${k + 1} từ`}
              inputMode="numeric"
              value={r.min}
              onChange={(e) => set(k, 'min', e.target.value)}
              className="w-20"
            />
            <span className="text-ink-3">–</span>
            <Input
              aria-label={`Bậc ${k + 1} đến`}
              inputMode="numeric"
              value={r.max}
              onChange={(e) => set(k, 'max', e.target.value)}
              className="w-20"
            />
            <span className="text-caption text-ink-3">khách</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="ml-auto"
              aria-label={`Bỏ bậc ${k + 1}`}
              disabled={rows.length <= 1}
              onClick={() => setRows((cur) => cur.filter((_, i) => i !== k))}
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={rows.length >= MAX_PAX_TIERS}
            onClick={() => {
              const last = toInt(rows[rows.length - 1]?.max ?? '') || 9;
              setRows((cur) => [...cur, { min: String(last + 1), max: String(last + 5) }]);
            }}
          >
            <Plus aria-hidden /> Thêm bậc
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setRows(toRows(DEFAULT_PAX_TIERS))}>
            Về mặc định
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="foc-per" className="text-body">
          FOC đoàn: 1 FOC /
        </Label>
        <Input
          id="foc-per"
          inputMode="numeric"
          value={foc}
          onChange={(e) => setFoc(e.target.value)}
          disabled={focLocked}
          className="w-20"
        />
        <span className="text-caption text-ink-3">
          khách trả tiền {focLocked ? '(cố định)' : `(mặc định ${DEFAULT_FOC_PER_PAYING})`}
        </span>
      </div>
      {error && (
        <p className="flex items-center gap-1.5 text-caption text-danger" role="alert">
          <CircleAlert aria-hidden className="size-3.5" /> {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Huỷ
        </Button>
        <Button type="submit" disabled={busy}>
          Lưu bậc
        </Button>
      </DialogFooter>
    </form>
  );
}
