import { Database, SearchX } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';

/**
 * Kho giá rỗng: chưa có giá nào (chưa bảng giá nào được duyệt) hoặc lọc không ra
 * (gợi ý nới ngày/khu vực hoặc tắt "Chỉ còn hiệu lực").
 */
export function RateEmpty({
  filtered,
  onClear,
  onlyValid,
  onShowAll,
}: {
  filtered: boolean;
  onClear: () => void;
  onlyValid: boolean;
  onShowAll: () => void;
}) {
  if (!filtered && !onlyValid)
    return (
      <EmptyState
        icon={Database}
        title="Kho giá chưa có giá nào"
        description="Giá vào Kho khi bảng giá được duyệt. Nhân viên giá nhập bảng giá, Quản lý duyệt."
      />
    );
  return (
    <EmptyState
      icon={SearchX}
      title="Không có kết quả với bộ lọc này"
      description="Thử nới ngày dùng hoặc khu vực, hoặc tắt “Chỉ còn hiệu lực” để xem cả giá sắp áp dụng và hết hiệu lực."
      action={
        <div className="flex gap-2">
          {onlyValid && (
            <Button variant="outline" onClick={onShowAll}>
              Tắt “Chỉ còn hiệu lực”
            </Button>
          )}
          {filtered && (
            <Button variant="ghost" onClick={onClear}>
              Xoá lọc
            </Button>
          )}
        </div>
      }
    />
  );
}
