import { useLanguage } from '@/lib/i18n';
import { Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { KeyboardHint, modKeyLabel } from '@/components/common/KeyboardHint';
import { CommandDialog, CommandInput } from '@/components/ui/command';
import { CommandResults } from './CommandResults';

/** ⌘K / Ctrl+K: đi nhanh tới trang theo quyền + lệnh tạo mới. Tìm dữ liệu thì dùng ô tìm của từng trang. */
export function CommandPalette({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { t } = useLanguage();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 w-full max-w-[360px] items-center gap-2 rounded-md border border-rule-strong bg-sheet px-2.5 text-table text-ink-3 transition-colors hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={t.topbar.searchLabel}
      >
        {!compact && <Compass aria-hidden className="size-4" />}
        <span className={compact ? 'flex-1 truncate text-center' : 'flex-1 truncate text-left'}>
          {compact ? t.topbar.searchShort : t.topbar.search}
        </span>
        {!compact && <KeyboardHint keys={[modKeyLabel(), 'K']} />}
      </button>
      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch('');
        }}
        title="Đi tới trang"
        description="Gõ tên trang hoặc lệnh"
        shouldFilter={false}
      >
        <CommandInput placeholder="Gõ tên trang, vd Kho giá, Báo giá…" value={search} onValueChange={setSearch} />
        {open && <CommandResults search={search} onDone={() => setOpen(false)} />}
      </CommandDialog>
    </>
  );
}
