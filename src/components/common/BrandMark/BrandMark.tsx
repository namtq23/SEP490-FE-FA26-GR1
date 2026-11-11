import badgeUrl from '@/assets/bbk-logo.png';
import enDarkUrl from '@/assets/logo/en-dark.png';
import enLightUrl from '@/assets/logo/en-light.png';
import viDarkUrl from '@/assets/logo/vi-dark.png';
import viLightUrl from '@/assets/logo/vi-light.png';
import { useDocumentLang } from '@/lib/use-document-lang';
import { cn } from '@/lib/utils';

const LOGOS = {
  vi: { light: viLightUrl, dark: viDarkUrl, alt: 'BBK – Hệ thống báo giá tour' },
  en: { light: enLightUrl, dark: enDarkUrl, alt: 'BBK – Tour Quotation System' },
} as const;

interface BrandMarkProps {
  /** Chỉ hiện huy hiệu tròn (sidebar thu gọn). */
  compact?: boolean;
  className?: string;
}

/**
 * Logo BBK nguyên khối (assets/BBK-logo): huy hiệu + "BBK" + dòng tên hệ thống.
 * Đổi ảnh theo ngôn ngữ (`<html lang>`: vi/en) và theme (CSS .brand-logo-light/-dark);
 * thu gọn chỉ còn huy hiệu.
 */
export function BrandMark({ compact, className }: BrandMarkProps) {
  const logo = LOGOS[useDocumentLang()];
  if (compact) {
    return (
      <img
        src={badgeUrl}
        alt="BBK"
        draggable={false}
        className={cn('size-9 shrink-0 select-none', className)}
      />
    );
  }
  return (
    <span className={cn('block w-52 max-w-full', className)}>
      <img
        src={logo.light}
        alt={logo.alt}
        draggable={false}
        className="brand-logo-light h-auto w-full select-none"
      />
      <img
        src={logo.dark}
        alt={logo.alt}
        draggable={false}
        className="brand-logo-dark h-auto w-full select-none"
      />
    </span>
  );
}
