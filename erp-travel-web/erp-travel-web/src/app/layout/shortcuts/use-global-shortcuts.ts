import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { NAV_GROUPS } from '../../router/nav-config';

/** Phím một ký tự chỉ chạy khi focus không ở ô nhập (WCAG 2.1.4). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return !!target.closest(
    'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="grid"]',
  );
}

/** `g h` trang đích · `g n` NCC · `g b` Bảng giá · `g k` Kho giá · `g q` Báo giá · `?` bảng phím tắt. Chỉ chạy khi có quyền. */
export function useGlobalShortcuts(onHelp: () => void): void {
  const navigate = useNavigate();
  const { can, landing } = usePermissions();
  const pendingG = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === '?') {
        e.preventDefault();
        onHelp();
        return;
      }
      if (pendingG.current !== null) {
        window.clearTimeout(pendingG.current);
        pendingG.current = null;
        if (e.key === 'h') return navigate(landing);
        const item = NAV_GROUPS.flatMap((g) => g.items).find(
          (i) => i.shortcut === e.key && i.key !== 'my-work',
        );
        if (item && item.visible((p) => can(p))) navigate(item.to((p) => can(p)));
        return;
      }
      if (e.key === 'g') pendingG.current = window.setTimeout(() => (pendingG.current = null), 1200);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, can, landing, onHelp]);
}
