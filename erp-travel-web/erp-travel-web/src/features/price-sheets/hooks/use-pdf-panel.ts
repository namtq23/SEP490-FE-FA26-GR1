import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import type { Id } from '@/types/common';

/**
 * Khung PDF hợp đồng (DESIGN › pdf-panel): rộng 25–60%, bước 5%; mặc định 40% ở ≥1440px — hoặc 35% khi ở 40%
 * ma trận không đủ chỗ cho mọi cột phân khúc — thu gọn ở 1280–1439px. `Alt+←/→` đổi rộng, `Alt+P` thu gọn/mở.
 * Nhớ theo người dùng (chỉ nhớ độ rộng khi người dùng tự kéo/đổi).
 * <1280px (EXPERIENCE › Responsive): panel thành Sheet, mặc định đóng, không ghi nhớ.
 */
export const PANEL_MIN = 25;
export const PANEL_MAX = 60;
export const PANEL_STEP = 5;
export const PANEL_DEFAULT = 40;
/** Mặc định khi ma trận sẽ chật ở 40%. */
export const PANEL_COMPACT_DEFAULT = 35;
/** Tay nắm kéo giữa ma trận và panel. */
const HANDLE_PX = 4;

export type PanelWidth = 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60;

export function snapPanelWidth(pct: number): PanelWidth {
  const snapped = Math.round(pct / PANEL_STEP) * PANEL_STEP;
  return Math.max(PANEL_MIN, Math.min(PANEL_MAX, snapped)) as PanelWidth;
}

/**
 * Rộng mặc định: 40%; nếu ở 40% phần còn lại cho ma trận hẹp hơn `mainMinWidth` (ô sẽ chật/tràn) thì 35%.
 * Chưa đo được khung (0) → 40%.
 */
export function defaultPanelWidth(containerWidth: number, mainMinWidth: number): PanelWidth {
  if (containerWidth <= 0 || mainMinWidth <= 0) return PANEL_DEFAULT;
  const mainAtDefault = containerWidth * (1 - PANEL_DEFAULT / 100) - HANDLE_PX;
  return mainAtDefault >= mainMinWidth ? PANEL_DEFAULT : PANEL_COMPACT_DEFAULT;
}

interface Stored {
  /** null = theo mặc định tự tính. */
  width: PanelWidth | null;
  /** null = theo độ rộng màn (≥1440 mở, 1280–1439 thu gọn). */
  collapsed: boolean | null;
}

// v2: v1 lưu cả độ rộng mặc định khi chỉ bấm thu gọn → không áp được mặc định 35%.
const storageKey = (userId: Id) => `bbk-erp-travel:pdf-panel:v2:${userId}`;

function readStored(userId: Id | undefined): Stored | null {
  if (!userId) return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<keyof Stored, unknown>>;
    return {
      width: typeof parsed.width === 'number' ? snapPanelWidth(parsed.width) : null,
      collapsed: typeof parsed.collapsed === 'boolean' ? parsed.collapsed : null,
    };
  } catch {
    return null;
  }
}

/** Bề rộng phần tử, cập nhật khi đổi cỡ (đo ngay trước lần vẽ đầu để không nháy 40% → 35%). */
function useElementWidth(el: HTMLElement | null): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return width;
}

/**
 * @param mainMinWidth bề rộng tối thiểu dễ đọc của phần bên trái (ma trận + lề), để chọn 40% hay 35%.
 * Gắn `containerRef` vào hàng chứa ma trận + panel.
 */
export function usePdfPanel(userId: Id | undefined, mainMinWidth = 0) {
  const wide = useMediaQuery('(min-width: 1440px)');
  /** ≥1280px: panel nằm cạnh ma trận; hẹp hơn: Sheet. */
  const docked = useMediaQuery('(min-width: 1280px)');
  const [stored, setStored] = useState<Stored | null>(() => readStored(userId));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [container, containerRef] = useState<HTMLElement | null>(null);
  const containerWidth = useElementWidth(container);
  const width = stored?.width ?? defaultPanelWidth(containerWidth, mainMinWidth);
  const collapsed = docked ? (stored?.collapsed ?? !wide) : !sheetOpen;

  const persist = useCallback(
    (next: Stored) => {
      setStored(next);
      if (!userId) return;
      try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
      } catch {
        /* bộ nhớ bị chặn: chỉ nhớ trong phiên */
      }
    },
    [userId],
  );

  const setWidth = useCallback(
    (pct: number) => persist({ width: snapPanelWidth(pct), collapsed: false }),
    [persist],
  );
  const setCollapsed = useCallback(
    (value: boolean) =>
      docked ? persist({ width: stored?.width ?? null, collapsed: value }) : setSheetOpen(!value),
    [persist, stored?.width, docked],
  );
  const toggle = useCallback(() => setCollapsed(!collapsed), [setCollapsed, collapsed]);
  /** Nhấp đúp tay nắm: về mặc định tự tính. */
  const reset = useCallback(() => persist({ width: null, collapsed: false }), [persist]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyP') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        // Panel nằm bên phải: Alt+← kéo mép trái sang trái → panel rộng ra.
        setWidth(width + (e.key === 'ArrowLeft' ? PANEL_STEP : -PANEL_STEP));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, setWidth, width]);

  return { width, collapsed, docked, container, containerRef, setWidth, setCollapsed, toggle, reset };
}

export type PdfPanelState = ReturnType<typeof usePdfPanel>;
