import { formatPercent } from '@/lib/format';

export interface HBarItem {
  key: string;
  label: string;
  /** 0–100. */
  pct: number;
  /** "3/7 báo giá". */
  caption?: string;
}

/** Thanh ngang có nhãn trực tiếp (chart-1), vd tỷ lệ chốt theo phân khúc. */
export function HorizontalBars({ items, onSelect }: { items: HBarItem[]; onSelect?: (key: string) => void }) {
  return (
    <ul className="grid gap-4">
      {items.map((item) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-2 text-table">
              <span className="text-ink">{item.label}</span>
              <span className="num text-ink-2">
                {item.caption && <span className="mr-2 text-caption text-ink-3">{item.caption}</span>}
                <span className="font-semibold text-primary-ink">{formatPercent(item.pct, 0)}</span>
              </span>
            </div>
            <svg className="h-2.5 w-full" aria-hidden>
              <rect x="0" y="0" width="100%" height="10" rx="2" className="fill-sheet-2" />
              <rect
                x="0"
                y="0"
                width={`${Math.min(100, Math.max(0, item.pct))}%`}
                height="10"
                rx="2"
                className="fill-chart-1"
              />
            </svg>
          </>
        );
        return (
          <li key={item.key}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(item.key)}
                className="grid w-full gap-1.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {body}
              </button>
            ) : (
              <div className="grid gap-1.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
