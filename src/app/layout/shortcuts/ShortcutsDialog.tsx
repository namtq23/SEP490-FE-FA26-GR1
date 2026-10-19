import { useLocation } from 'react-router';
import { KeyboardHint, modKeyLabel } from '@/components/common/KeyboardHint';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { NAV_GROUPS } from '../../router/nav-config';
import { screenShortcutGroups, shortcutScreen, type ShortcutGroup } from './shortcut-groups';

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Bảng phím tắt (`?`): nhóm Toàn cục + nhóm của màn đang mở (Ma trận · Báo giá · Khảo sát);
 * chỉ liệt kê phím của quyền hiện tại.
 */
export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const { can } = usePermissions();
  const { pathname } = useLocation();
  const navItems = NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.shortcut && i.visible((p) => can(p)));
  const global: ShortcutGroup = {
    title: 'Toàn cục',
    rows: [
      { keys: [modKeyLabel(), 'K'], mode: 'combo', label: 'Tìm kiếm & lệnh nhanh' },
      { keys: ['g', 'h'], mode: 'sequence', label: 'Về trang chính' },
      ...navItems
        .filter((i) => i.shortcut !== 'h')
        .map((i) => ({ keys: ['g', i.shortcut as string], mode: 'sequence' as const, label: i.label })),
      { keys: ['?'], mode: 'combo', label: 'Mở bảng phím tắt' },
      { keys: ['Esc'], mode: 'combo', label: 'Đóng lớp trên cùng' },
    ],
  };
  const groups = [...screenShortcutGroups(shortcutScreen(pathname), (p) => can(p), modKeyLabel()), global];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-section">Phím tắt</DialogTitle>
          <DialogDescription>Phím một ký tự không chạy khi đang gõ trong ô nhập.</DialogDescription>
        </DialogHeader>
        {groups.map((g) => (
          <section key={g.title}>
            <h3 className="mb-2 font-sans text-label text-ink-3 uppercase">{g.title}</h3>
            <ul className="divide-y divide-rule">
              {g.rows.map((r) => (
                <li key={r.label} className="flex min-h-row items-center justify-between gap-4 text-table">
                  <span>{r.label}</span>
                  <KeyboardHint keys={r.keys} mode={r.mode} className="shrink-0" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
}
