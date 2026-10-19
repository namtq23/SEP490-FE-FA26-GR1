import { formatPercent } from '@/lib/format';

/**
 * % lãi gộp để hiển thị: 1 số lẻ ("11,9%"). Khi làm tròn chạm sàn nhưng thực tế vẫn dưới sàn
 * (11,96% với sàn 12%) thì hiện 2 số lẻ cắt xuống ("11,96%") — tránh câu "Lãi gộp 12,0% — dưới sàn 12%".
 */
export function formatMarginPct(pct: number, floorPct: number | null): string {
  if (floorPct !== null && pct < floorPct && Math.round(pct * 10) / 10 >= floorPct) {
    return formatPercent(Math.floor(pct * 100) / 100, 2);
  }
  return formatPercent(pct);
}
