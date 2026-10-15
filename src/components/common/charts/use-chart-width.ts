import { useLayoutEffect, useState } from 'react';

/**
 * Bề rộng hiển thị của khung biểu đồ, dùng làm bề rộng viewBox: 1 đơn vị SVG = 1px nên chữ trục giữ đúng cỡ
 * caption ở mọi bề rộng (không phóng to ở 1440px hay co còn ~8px ở 1280px).
 */
export function useChartWidth(fallback: number) {
  const [el, ref] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    if (!el) return;
    const apply = (w: number) => w > 0 && setWidth(Math.round(w));
    apply(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => apply(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [ref, width] as const;
}
