import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface PriceSaveBarProps {
  /** Số thay đổi chưa lưu; 0 thì thanh vẫn hiện nhưng nút Lưu bị khóa. */
  dirtyCount: number;
  saving?: boolean;
  /** Khóa nút Lưu (vd ngữ cảnh chưa hợp lệ). */
  disabled?: boolean;
  /** Lý do đang khóa, hiện cạnh nút. */
  disabledReason?: string;
  error?: string | null;
  /** Nhãn nút, mặc định "Lưu vào Kho giá". */
  saveLabel?: string;
  onSave: () => void;
  /** Có thì hiện nút "Bỏ thay đổi" khi còn thay đổi chưa lưu. */
  onDiscard?: () => void;
  /** Nội dung thêm bên trái (vd tổng, ghi chú). */
  children?: ReactNode;
}

/**
 * Thanh thao tác dính đáy trang nhập giá: luôn thấy khi cuộn bảng dài và khi đổi tab, nên không phải cuộn
 * lên đầu trang để lưu. Cùng kiểu với khay so sánh của Kho giá.
 */
export function PriceSaveBar({
  dirtyCount,
  saving,
  disabled,
  disabledReason,
  error,
  saveLabel = 'Lưu vào Kho giá',
  onSave,
  onDiscard,
  children,
}: PriceSaveBarProps) {
  return (
    <div
      role="region"
      aria-label="Thao tác lưu giá"
      className="sticky bottom-0 z-20 -mx-page-x mt-auto flex min-h-14 flex-wrap items-center gap-3 border-t border-rule-strong bg-sheet px-page-x py-2 shadow-lg"
    >
      <p className="text-table text-ink-2" aria-live="polite">
        {dirtyCount > 0 ? (
          <span className="font-semibold text-ink">{dirtyCount} thay đổi chưa lưu</span>
        ) : (
          'Chưa có thay đổi'
        )}
      </p>
      {children}
      {error && (
        <p role="alert" className="min-w-0 flex-1 text-caption text-danger">
          {error}
        </p>
      )}
      <div className="ml-auto flex items-center gap-2">
        {disabledReason && dirtyCount > 0 && <span className="text-caption text-ink-3">{disabledReason}</span>}
        {onDiscard && dirtyCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onDiscard} disabled={saving}>
            Bỏ thay đổi
          </Button>
        )}
        <Button disabled={dirtyCount === 0 || disabled || saving} onClick={onSave}>
          {saving ? 'Đang lưu…' : dirtyCount > 0 ? `${saveLabel} (${dirtyCount})` : saveLabel}
        </Button>
      </div>
    </div>
  );
}
