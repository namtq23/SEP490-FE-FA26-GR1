import { useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { formatNumber } from '@/lib/format';
import type { Id, ServiceType } from '@/types/common';
import type { ManualItemInput, Quotation } from '../../services/quotation.types';
import { PriceDrawerBody } from './PriceDrawerBody';

export interface PriceDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: Quotation;
  dayNo: number;
  initialType?: ServiceType;
  regionName?: string;
  segmentName?: string;
  onAddRates: (dayNo: number, cellIds: Id[]) => Promise<Id[]>;
  onAddManual: (input: ManualItemInput) => Promise<Id[]>;
  /** Sau khi thêm: ngăn đóng, focus dòng mới đầu tiên. */
  onAdded: (ids: Id[]) => void;
}

/**
 * Ngăn Kho giá (price-drawer / RatePickerSheet): Sheet phải 720px, lọc sẵn theo ngày đang chọn, khu vực,
 * phân khúc, ngày sử dụng; chọn nhiều → "Thêm vào Ngày n" với snapshot giá vốn. Dựng tạm trong feature
 * báo giá trên hook Kho giá (chỉ đọc) — thay được bằng RatePicker dùng chung khi có.
 */
export function PriceDrawer(props: PriceDrawerProps) {
  const [session, setSession] = useState(0);
  const [prevOpen, setPrevOpen] = useState(props.open);
  // Mỗi lần mở là một phiên mới (bỏ chọn cũ, về lọc theo ngày).
  if (props.open !== prevOpen) {
    setPrevOpen(props.open);
    if (props.open) setSession((s) => s + 1);
  }

  return (
    <Sheet open={props.open} onOpenChange={props.onOpenChange}>
      <SheetContent side="right" size="drawer" className="gap-0" aria-describedby="price-drawer-desc">
        <SheetHeader className="border-b border-rule px-5 pt-4 pb-3">
          <SheetTitle className="font-serif text-title">Thêm dịch vụ từ Kho giá</SheetTitle>
          <SheetDescription id="price-drawer-desc" className="text-ink-3">
            <span className="text-caption">
              {props.quote.apiDetail ? 'Giá NET từ Kho giá' : 'Giá NET đã duyệt'} · quy đổi theo tỷ giá của
              báo giá {formatNumber(props.quote.exchangeRate)} ₫/US$
            </span>
          </SheetDescription>
        </SheetHeader>
        <PriceDrawerBody key={`${props.dayNo}-${session}`} {...props} />
      </SheetContent>
    </Sheet>
  );
}
