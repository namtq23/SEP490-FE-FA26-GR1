import { useEffect, useRef } from 'react';
import { isTypingTarget } from '@/app/layout/shortcuts/use-global-shortcuts';

interface BuilderShortcuts {
  /** `n` chỉ chạy khi báo giá sửa được. */
  canAdd: boolean;
  onAdd: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onSave: () => void;
}

/**
 * Phím tắt Trình tạo báo giá (EXPERIENCE › Interaction Primitives): `n` thêm dịch vụ vào ngày đang chọn,
 * `[` `]` chuyển ngày, `Ctrl/⌘+S` lưu nháp. Phím một ký tự tắt khi đang gõ hoặc có hộp thoại/ngăn mở,
 * và nhường chuỗi `g x` của phím toàn cục (`g n` = mở Nhà cung cấp, không phải thêm dịch vụ).
 */
export function useBuilderShortcuts(handlers: BuilderShortcuts): void {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    let lastG = 0;
    const onKey = (e: KeyboardEvent) => {
      const h = ref.current;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        h.onSave();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
      if (e.key === 'g') {
        lastG = Date.now();
        return;
      }
      if (Date.now() - lastG < 1200) {
        lastG = 0;
        return;
      }
      if (e.key === 'n' && h.canAdd) {
        e.preventDefault();
        h.onAdd();
      } else if (e.key === '[') {
        e.preventDefault();
        h.onPrevDay();
      } else if (e.key === ']') {
        e.preventDefault();
        h.onNextDay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
