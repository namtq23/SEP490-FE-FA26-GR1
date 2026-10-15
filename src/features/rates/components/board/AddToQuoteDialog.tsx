import { useState } from 'react';
import { Link } from 'react-router';
import { DisabledReason } from '@/components/common/DisabledReason';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useAddRateItems, useQuotations } from '@/features/quotes/hooks/use-quotes';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import { entryFor } from '../../hooks/use-compare-board';
import type { RateEntry } from '../../services/rate.types';
import type { CompareItem } from '../../utils/compare-board';

interface AddToQuoteDialogProps {
  item: CompareItem | null;
  /** Mọi ô của mục (mọi phân khúc/mùa) — chọn ô theo phân khúc của báo giá và ngày của ngày đó. */
  entries: RateEntry[];
  useDate: ISODate;
  segmentName: (id: Id) => string;
  onOpenChange: (open: boolean) => void;
}

const dayDate = (q: Quotation, dayNo: number) => addDays(q.departureDate, dayNo - 1);

/** Ngày mặc định: trùng ngày dùng đang tra; không thì ngày đầu cùng khu vực; không thì Ngày 1. */
function defaultDay(q: Quotation, item: CompareItem, useDate: ISODate): number {
  const days = Array.from({ length: q.days }, (_, i) => i + 1);
  return (
    days.find((d) => dayDate(q, d) === useDate) ??
    q.itinerary.find((d) => d.regionId === item.regionId)?.dayNo ??
    1
  );
}

/** "Thêm vào báo giá…": chọn báo giá Nháp của mình + ngày → thêm dòng kèm snapshot giá vốn. */
export function AddToQuoteDialog({
  item,
  entries,
  useDate,
  segmentName,
  onOpenChange,
}: AddToQuoteDialogProps) {
  const { user } = usePermissions();
  const drafts = useQuotations({ status: 'draft', ownerId: user?.id }, !!item && !!user);
  const add = useAddRateItems();
  const [quoteId, setQuoteId] = useState<Id | null>(null);
  const [dayNo, setDayNo] = useState<number | null>(null);
  const quotes = (drafts.data ?? []).map((r) => r.quote).filter((q) => !q.supersededById);
  const quote = quotes.find((q) => q.id === quoteId) ?? quotes[0];
  const day = quote && item ? (dayNo ?? defaultDay(quote, item, useDate)) : 1;
  const date = quote ? dayDate(quote, day) : useDate;
  const entry = quote && item ? entryFor(entries, item.serviceItemId, quote.segmentId, date) : undefined;
  const reason = !quote
    ? 'Chưa có báo giá Nháp'
    : !entry
      ? `Mục này chưa có giá phân khúc ${segmentName(quote.segmentId)}`
      : null;

  const close = (o: boolean) => {
    if (!o) {
      setQuoteId(null);
      setDayNo(null);
    }
    onOpenChange(o);
  };
  const submit = () => {
    if (!quote || !entry) return;
    add.mutate({ id: quote.id, dayNo: day, cellIds: [entry.cellId] }, { onSuccess: () => close(false) });
  };

  return (
    <Dialog open={!!item} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-section">Thêm vào báo giá</DialogTitle>
          <DialogDescription>
            {item?.supplierName} · {item?.serviceName}
          </DialogDescription>
        </DialogHeader>
        {!drafts.isLoading && quotes.length === 0 ? (
          <p className="text-body text-ink-2">
            Bạn chưa có báo giá Nháp nào.{' '}
            <Link to="/quotes/new" className="font-medium text-primary hover:underline">
              Tạo báo giá
            </Link>
          </p>
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="atq-quote" className="text-caption text-ink-2">
                Báo giá Nháp của bạn
              </Label>
              <Select
                value={quote?.id ?? ''}
                onValueChange={(v) => {
                  setQuoteId(v);
                  setDayNo(null);
                }}
              >
                <SelectTrigger id="atq-quote" className="w-full">
                  <SelectValue placeholder={drafts.isLoading ? 'Đang tải…' : 'Chọn báo giá'} />
                </SelectTrigger>
                <SelectContent>
                  {quotes.map((q) => (
                    <SelectItem key={q.id} value={q.id}>
                      <span className="font-mono">{q.code}</span> · {q.partnerName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {quote && (
              <div className="grid gap-1.5">
                <Label htmlFor="atq-day" className="text-caption text-ink-2">
                  Ngày
                </Label>
                <Select value={String(day)} onValueChange={(v) => setDayNo(Number(v))}>
                  <SelectTrigger id="atq-day" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: quote.days }, (_, i) => i + 1).map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        Ngày {d} · {formatDate(dayDate(quote, d))}
                        {quote.itinerary.find((x) => x.dayNo === d)?.title
                          ? ` · ${quote.itinerary.find((x) => x.dayNo === d)?.title}`
                          : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {quote && entry && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-sheet-2 px-3 py-2 text-table">
                <span className="text-ink-3">Giá vốn chụp lại · {segmentName(quote.segmentId)}</span>
                <MoneyText value={entry.net} currency={entry.currency} className="font-semibold text-ink" />
                <StatusBadge entity="rate" status={entry.validity} />
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)}>
            Huỷ
          </Button>
          <DisabledReason reason={reason}>
            <Button disabled={!!reason || add.isPending} onClick={submit}>
              Thêm vào Ngày {day}
            </Button>
          </DisabledReason>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
