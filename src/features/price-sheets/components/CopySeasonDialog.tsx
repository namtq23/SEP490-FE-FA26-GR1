import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { STATUS_MAP } from '@/components/common/StatusBadge/status-map';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formatAmount, formatSignedPercent } from '@/lib/format';
import type { Currency, Id } from '@/types/common';
import { useCopySources, useSourceCells } from '../hooks/use-price-sheets';
import type { PriceCellPatch } from '../services/price-sheet.types';
import { netPrice } from '../utils/cell-price';
import { copySeasonCells, isValidCopyPercent, ROUNDING_NOTE } from '../utils/copy-season';

export interface CopySeasonResult {
  patches: PriceCellPatch[];
  sourceSheetId: Id;
  sourceSeasonId: Id;
  seasonName: string;
  /** Mã HĐ của bảng nguồn — hiện trong thông báo vì có thể khác HĐ đang nhập. */
  contractCode: string;
  percent: number;
}

interface CopySeasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sheetId: Id;
  currency: Currency;
  /** Mùa nguồn gợi ý (mùa liền trước). */
  defaultSeasonId?: Id;
  /** Tên NCC — nhắc rõ nguồn sao chép chỉ gói trong NCC này. */
  supplierName?: string;
  labelOf: (serviceItemId: Id, segmentId: Id) => string;
  onConfirm: (result: CopySeasonResult) => void;
}

/** "Sao chép từ mùa…": mùa nguồn cùng NCC (trừ Nháp), ±% (−50…+100, bước 0,5), xem trước 3 ô. */
export function CopySeasonDialog(p: CopySeasonDialogProps) {
  const sources = useCopySources(p.open ? p.sheetId : undefined);
  const [picked, setPicked] = useState<Id>();
  const sourceId =
    picked ??
    sources.data?.find((s) => s.seasonId === p.defaultSeasonId)?.sheetId ??
    sources.data?.[0]?.sheetId;
  const source = sources.data?.find((s) => s.sheetId === sourceId);
  const cells = useSourceCells(p.open ? sourceId : undefined);
  const [pctText, setPctText] = useState('0');
  const pct = Number(pctText.replace(',', '.').replace('−', '-'));
  const valid = pctText.trim() !== '' && isValidCopyPercent(pct);
  const patches = useMemo(
    () => (cells.data && valid ? copySeasonCells(cells.data, pct) : []),
    [cells.data, valid, pct],
  );
  const samples = (cells.data ?? []).filter((c) => netPrice(c) !== null).slice(0, 3);

  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-serif text-section">Sao chép từ mùa…</DialogTitle>
          <DialogDescription>
            Chỉ lấy được bảng giá của{' '}
            {p.supplierName ? <strong>{p.supplierName}</strong> : 'cùng nhà cung cấp'} — mùa hoặc hợp đồng
            khác đều được, điều chỉnh theo %.
          </DialogDescription>
        </DialogHeader>
        {/* `minmax(0,1fr)`: cột lưới mặc định không hẹp hơn nội dung, nên nhãn nguồn dài sẽ nong
            hộp thoại rộng quá nền của nó. */}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="copy-source" className="text-table font-medium text-ink">
              Bảng giá nguồn
            </label>
            <Select value={sourceId ?? ''} onValueChange={setPicked}>
              <SelectTrigger id="copy-source" className="w-full min-w-0">
                {/* Nhãn nguồn ("HD-2026-0013 v2 · Tết_2026 · Đã duyệt · 6 ô") dài hơn ô thì cắt "…",
                    vì `SelectTrigger` mặc định `whitespace-nowrap` sẽ đẩy rộng cả hộp thoại. */}
                <SelectValue placeholder="Chọn mùa" className="truncate" />
              </SelectTrigger>
              <SelectContent>
                {sources.data?.map((s) => (
                  <SelectItem key={s.sheetId} value={s.sheetId}>
                    {/* v{n} là phiên bản của hợp đồng/bảng giá nên đứng liền mã HĐ, không dính vào tên mùa. */}
                    {s.contractCode} v{s.version}
                    {/* Cùng HĐ nguyên tắc nhưng khác đợt offer thì giá khác nhau, nên phải phân biệt. */}
                    {s.addendumLabel && ` · ${s.addendumLabel}`} · {s.seasonName} ·{' '}
                    {STATUS_MAP.priceSheet[s.status].label} · {s.cellCount} ô
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="copy-percent" className="text-table font-medium text-ink">
              Điều chỉnh (%)
            </label>
            <Input
              id="copy-percent"
              value={pctText}
              inputMode="decimal"
              aria-invalid={!valid}
              aria-describedby="copy-percent-note"
              className="text-right tabular-nums"
              onChange={(e) => setPctText(e.target.value)}
            />
          </div>
        </div>
        <p id="copy-percent-note" className={valid ? 'text-caption text-ink-3' : 'text-caption text-danger'}>
          {valid ? ROUNDING_NOTE : 'Nhập % từ −50 đến +100, bước 0,5'}
        </p>
        <section aria-label="Xem trước" className="rounded-md border border-rule bg-sheet-2 p-3">
          <h3 className="mb-2 text-label text-ink-3">Xem trước 3 ô mẫu</h3>
          {cells.isLoading && <Skeleton className="h-16 w-full" />}
          <ul className="flex flex-col gap-1.5">
            {samples.map((c) => {
              const after = patches.find(
                (x) => x.serviceItemId === c.serviceItemId && x.segmentId === c.segmentId,
              );
              const next = after
                ? netPrice({ commonPrice: after.commonPrice ?? null, offerPrice: after.offerPrice ?? null })
                : null;
              return (
                <li key={c.id} className="flex items-center gap-2 text-table">
                  <span className="min-w-0 flex-1 truncate text-ink-2">
                    {p.labelOf(c.serviceItemId, c.segmentId)}
                  </span>
                  <span className="num text-ink-3">{formatAmount(netPrice(c) ?? 0, p.currency)}</span>
                  <ArrowRight aria-hidden className="size-3.5 text-ink-3" />
                  <span className="num w-28 font-semibold text-ink">
                    {next === null ? '—' : formatAmount(next, p.currency)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <DialogFooter>
          <Button variant="outline" onClick={() => p.onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            disabled={!valid || !source || patches.length === 0}
            onClick={() =>
              source &&
              p.onConfirm({
                patches,
                sourceSheetId: source.sheetId,
                sourceSeasonId: source.seasonId,
                seasonName: source.seasonName,
                contractCode: source.contractCode,
                percent: pct,
              })
            }
          >
            Sao chép {patches.length} ô {valid && pct !== 0 ? formatSignedPercent(pct, pct % 1 ? 1 : 0) : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
