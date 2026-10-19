import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge mặc định không biết các token có tên của app (styles/theme.css), nên coi
 * `text-caption` là màu chữ (gộp nhầm với `text-ink-3`, mất cỡ chữ) và không biết `max-w-drawer`
 * thay được `max-w-sm`. Khai báo token ở đây để mọi `cn()` gộp đúng nhóm.
 */
export const FONT_SIZE_TOKENS = [
  'display',
  'title',
  'section',
  'figure',
  'figure-lg',
  'body',
  'body-strong',
  'table',
  'table-dense',
  'label',
  'caption',
  'mono',
] as const;

const SPACING_TOKENS = [
  'row-dense',
  'row',
  'row-comfort',
  'matrix-cell',
  'sidebar',
  'sidebar-collapsed',
  'topbar',
  'summary-panel',
  'drawer',
  'page-x',
  'section-gap',
];

const CONTAINER_TOKENS = ['form', 'page-narrow', 'drawer'];

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [...FONT_SIZE_TOKENS],
      spacing: SPACING_TOKENS,
      container: CONTAINER_TOKENS,
    },
  },
});

/** Gộp className (clsx + tailwind-merge biết token của app). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
