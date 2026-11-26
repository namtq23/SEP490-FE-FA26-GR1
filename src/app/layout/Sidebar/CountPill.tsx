/** Số đếm bên phải mục menu (thu gọn sidebar → chấm). Ẩn khi n = 0. */
export function CountPill({ n, label, collapsed }: { n: number; label: string; collapsed: boolean }) {
  if (!n) return null;
  if (collapsed) {
    return (
      <span
        role="status"
        aria-label={label}
        className="absolute top-1 right-1 size-2 rounded-full bg-gold ring-2 ring-sheet"
      />
    );
  }
  return (
    <span
      role="status"
      aria-label={label}
      title={label}
      className="ml-auto min-w-5 rounded-full bg-gold-wash px-1.5 text-center text-caption leading-5 font-semibold text-gold-ink tabular-nums"
    >
      {n > 99 ? '99+' : n}
    </span>
  );
}
