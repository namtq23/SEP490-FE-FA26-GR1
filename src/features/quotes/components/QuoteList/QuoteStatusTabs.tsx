import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { STATUS_TABS, type StatusTab } from '../../utils/list-filters';

/** Màu số đếm theo trạng thái — khớp màu badge trạng thái và tab của màn Bảng giá. */
const COUNT_TONE: Record<StatusTab, string> = {
  all: 'bg-primary-wash text-primary-ink',
  draft: 'bg-sheet-2 text-ink-2',
  sent: 'bg-violet-wash text-violet-ink',
  under_review: 'bg-gold-wash text-gold-ink',
  confirmed: 'bg-success-wash text-success',
  cancelled: 'bg-danger-wash text-danger',
};

interface QuoteStatusTabsProps {
  value: StatusTab;
  counts: Record<StatusTab, number> | undefined;
  onChange: (tab: StatusTab) => void;
  children: ReactNode;
}

/** Tab trạng thái có số đếm: Tất cả · Nháp · Đã gửi · Đã xác nhận · Huỷ (S17). */
export function QuoteStatusTabs({ value, counts, onChange, children }: QuoteStatusTabsProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as StatusTab)} className="gap-4">
      <div className="border-b border-rule">
        <TabsList variant="line" aria-label="Lọc theo trạng thái" className="h-9">
          {/* Ẩn tab trạng thái đang trống (vd Huỷ 0) trừ khi đang chọn. */}
          {STATUS_TABS.filter(
            (t) => !counts || t.value === 'all' || t.value === value || counts[t.value] > 0,
          ).map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="gap-2 px-3">
              {t.label}
              {counts && (
                <span className={cn('num rounded-sm px-1.5 text-caption', COUNT_TONE[t.value])}>
                  {counts[t.value]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={value} className="flex flex-col gap-4">
        {children}
      </TabsContent>
    </Tabs>
  );
}
