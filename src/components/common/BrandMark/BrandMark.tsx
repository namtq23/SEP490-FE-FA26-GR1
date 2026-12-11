import badgeUrl from '@/assets/bbk-logo.png';
import viDarkUrl from '@/assets/logo/vi-dark.png';
import viLightUrl from '@/assets/logo/vi-light.png';
import zhDarkUrl from '@/assets/logo/zh-dark.png';
import zhLightUrl from '@/assets/logo/zh-light.png';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const LOGOS = {
  vi: { light: viLightUrl, dark: viDarkUrl },
  zh: { light: zhLightUrl, dark: zhDarkUrl },
} as const;

interface BrandMarkProps {
  /** Chỉ hiện huy hiệu tròn (sidebar thu gọn). */
  compact?: boolean;
  /** Logo lớn (trang đăng nhập). */
  large?: boolean;
  className?: string;
}

/**
 * Logo BBK nguyên khối (assets/BBK-logo): huy hiệu + "BBK" + dòng tên hệ thống.
 * Đổi ảnh theo ngôn ngữ giao diện (vi/zh) và theme (CSS .brand-logo-light/-dark);
 * thu gọn chỉ còn huy hiệu.
 */
export function BrandMark({ compact, large, className }: BrandMarkProps) {
  const { lang, t } = useLanguage();
  const logo = LOGOS[lang];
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
    <span className={cn('block max-w-full', large ? 'w-80' : 'w-52', className)}>
      <img
        src={logo.light}
        alt={t.brand.alt}
        draggable={false}
        className={cn('brand-logo-light w-auto max-w-full object-contain object-left select-none', large ? 'h-20' : 'h-[52px]')}
      />
      <img
        src={logo.dark}
        alt={t.brand.alt}
        draggable={false}
        className={cn('brand-logo-dark w-auto max-w-full object-contain object-left select-none', large ? 'h-20' : 'h-[52px]')}
      />
    </span>
  );
}
