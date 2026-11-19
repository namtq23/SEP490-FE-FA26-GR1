import { Check, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HTML_LANG, LANGS, useLanguage } from '@/lib/i18n';

const SHORT = { vi: 'VI', zh: '中' } as const;

/** Nút đổi ngôn ngữ giao diện ở topbar: Tiếng Việt · 中文. Dữ liệu nhập từ database không dịch. */
export function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`${t.lang.label}: ${t.lang[lang]}`}
          className="gap-1 px-2"
        >
          <Languages aria-hidden strokeWidth={1.5} />
          <span className="text-caption font-semibold">{SHORT[lang]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-caption font-medium text-ink-3">{t.lang.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGS.map((l) => (
          <DropdownMenuItem key={l} onSelect={() => setLang(l)} lang={HTML_LANG[l]}>
            <span className="w-6 text-caption font-semibold text-ink-3">{SHORT[l]}</span>
            <span className="flex-1">{t.lang[l]}</span>
            {l === lang && <Check aria-label={t.account.current} className="text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
