import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface PriceTabDef {
  value: string;
  label: string;
  /** Số đếm nhỏ cạnh nhãn (vd số quy tắc, số giá). */
  count?: number;
  content: ReactNode;
  /** Giữ nội dung đã dựng (chỉ ẩn) khi chuyển tab, để không mất trạng thái bên trong như ô đang chọn trong ma trận. */
  keepMounted?: boolean;
}

interface PriceTabsProps {
  tabs: PriceTabDef[];
  value: string;
  onValueChange: (value: string) => void;
  /** Nhãn truy cập cho nhóm tab. */
  label: string;
  /** Class thêm cho thanh tab (vd `px-5` khi đặt trong khung có lề). */
  listClassName?: string;
}

/**
 * Thanh tab gạch chân dùng chung cho trang nhập giá, hồ sơ NCC và khung xem nhanh Kho giá, để dữ liệu dài
 * chia thành từng tab thay vì một trang cuộn. Giữ state của trang cha ngoài tab (nháp không mất khi đổi tab).
 */
export function PriceTabs({ tabs, value, onValueChange, label, listClassName }: PriceTabsProps) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className="gap-4">
      <TabsList
        variant="line"
        aria-label={label}
        className={cn(
          'h-auto w-full justify-start gap-4 rounded-none border-b border-rule-strong p-0',
          listClassName,
        )}
      >
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="h-10 flex-none rounded-none px-1 text-body">
            {t.label}
            {t.count !== undefined && (
              <span className="text-caption font-normal text-ink-3 tabular-nums">{t.count}</span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent
          key={t.value}
          value={t.value}
          forceMount={t.keepMounted ? true : undefined}
          // Radix không tự ẩn nội dung forceMount: tab không chọn vẫn hiện chồng lên nhau nếu thiếu dòng này.
          className={t.keepMounted ? 'data-[state=inactive]:hidden' : undefined}
        >
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
