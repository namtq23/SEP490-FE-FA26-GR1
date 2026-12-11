/** Tiến độ x/y ô (chỉ số, không thanh). Muted cho bảng trả về / hết hiệu lực. */
export function ProgressMeter({ filled, total, muted }: { filled: number; total: number; muted?: boolean }) {
  return (
    <span
      className={muted ? 'whitespace-nowrap text-ink-3 tabular-nums' : 'whitespace-nowrap text-ink-2 tabular-nums'}
      aria-label={`Đã nhập ${filled}/${total} ô`}
    >
      {filled}/{total}
    </span>
  );
}
