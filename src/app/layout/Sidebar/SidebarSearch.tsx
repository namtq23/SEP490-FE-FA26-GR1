import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { KeyboardHint } from '@/components/common/KeyboardHint';
import { Command } from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { isTypingTarget } from '../shortcuts/use-global-shortcuts';
import { CommandResults } from './CommandResults';

/** Gõ không dấu vẫn ra: "bao gia" khớp "Báo giá". */
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
const filterPages = (value: string, search: string) => (fold(value).includes(fold(search).trim()) ? 1 : 0);

/**
 * Ô tìm đầu sidebar: gõ thẳng để đi nhanh tới trang theo quyền + lệnh tạo mới, kết quả xổ ngay dưới ô
 * (không mở hộp thoại). Phím `/` đưa con trỏ vào ô. Tìm dữ liệu thì dùng ô tìm của từng trang.
 * Sidebar thu gọn → chỉ còn icon; bấm icon hoặc `/` thì ô nhập hiện cạnh rail.
 */
export function SidebarSearch({ collapsed }: { collapsed: boolean }) {
  const { t } = useLanguage();
  const [active, setActive] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const activate = () => {
    setActive(true);
    // Sidebar thu gọn: ô nhập chỉ mount khi active → đợi một khung hình rồi mới focus.
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const close = () => {
    setQuery('');
    setActive(false);
    inputRef.current?.blur();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      e.preventDefault();
      activate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const field = (
    <div
      className={cn(
        'flex h-9 items-center gap-2.5 rounded-md bg-glass-hover px-2.5 text-body text-ink-3 transition-colors',
        'focus-within:bg-sheet focus-within:text-ink-2 focus-within:ring-2 focus-within:ring-ring',
        !active && 'hover:bg-glass-hover',
      )}
    >
      <Search aria-hidden className="size-[18px] shrink-0" strokeWidth={1.75} />
      <CommandPrimitive.Input
        ref={inputRef}
        value={query}
        onValueChange={setQuery}
        onFocus={() => setActive(true)}
        onBlur={() => {
          setActive(false);
          setQuery('');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
          }
        }}
        placeholder={t.topbar.search}
        aria-label={t.topbar.searchLabel}
        aria-keyshortcuts="/"
        className="min-w-0 flex-1 bg-transparent text-ink outline-hidden placeholder:text-ink-3"
      />
      {!active && <KeyboardHint keys={['/']} />}
    </div>
  );

  // Giữ focus ở ô nhập khi bấm vào kết quả, kẻo blur đóng danh sách trước khi kịp chọn.
  const results = (
    <div
      onMouseDown={(e) => e.preventDefault()}
      className="rounded-lg border glass-pop p-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-3"
    >
      <CommandResults onDone={close} />
    </div>
  );

  if (collapsed) {
    return (
      <div className="relative">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={activate}
              aria-label={t.topbar.searchLabel}
              aria-keyshortcuts="/"
              className={cn(
                'mx-auto flex h-9 w-10 items-center justify-center rounded-md bg-glass-hover text-ink-3 transition-colors hover:text-ink-2',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
              )}
            >
              <Search aria-hidden className="size-[18px]" strokeWidth={1.75} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{t.topbar.search}</TooltipContent>
        </Tooltip>
        {active && (
          <Command
            loop
            filter={filterPages}
            className="absolute top-0 left-full z-40 ml-3 w-72 gap-1 overflow-visible bg-transparent"
          >
            {field}
            {results}
          </Command>
        )}
      </div>
    );
  }

  return (
    <Command loop filter={filterPages} className="relative overflow-visible bg-transparent">
      {field}
      {active && <div className="absolute inset-x-0 top-full z-40 mt-1">{results}</div>}
    </Command>
  );
}
