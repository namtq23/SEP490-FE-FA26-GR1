import { X } from 'lucide-react';
import type { DiffCounts } from '../../utils/sheet-diff';

/** Chip đếm: "14 thay đổi · 2 mới · 1 lỗi · 33 không đổi". */
export function DiffChips({ counts }: { counts: DiffCounts }) {
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Tóm tắt thay đổi">
      <li className="rounded-sm border border-rule-strong bg-sheet px-2 py-0.5 text-caption text-ink-2">
        {counts.changed} thay đổi
      </li>
      <li className="rounded-sm bg-success-wash px-2 py-0.5 text-caption text-success">{counts.new} mới</li>
      {counts.error > 0 && (
        <li className="inline-flex items-center gap-1 rounded-sm bg-danger-wash px-2 py-0.5 text-caption text-danger">
          <X aria-hidden className="size-3" />
          {counts.error} lỗi
        </li>
      )}
      <li className="rounded-sm border border-rule bg-sheet px-2 py-0.5 text-caption text-ink-3">
        {counts.unchanged} không đổi
      </li>
    </ul>
  );
}
