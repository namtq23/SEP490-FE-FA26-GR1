import { Pencil } from 'lucide-react';
import { useState } from 'react';

interface EditableTitleProps {
  value: string;
  editable: boolean;
  onCommit: (value: string) => void;
}

/** Tiêu đề serif sửa được tại chỗ (tên tour): bấm để sửa, `Enter` lưu, `Esc` huỷ; rỗng thì giữ tên cũ. */
export function EditableTitle({ value, editable, onCommit }: EditableTitleProps) {
  const [draft, setDraft] = useState<string | null>(null);
  if (!editable) return <>{value}</>;

  const commit = () => {
    const next = draft?.trim();
    if (next && next !== value) onCommit(next.slice(0, 160));
    setDraft(null);
  };

  if (draft !== null) {
    return (
      <input
        autoFocus
        value={draft}
        aria-label="Tên tour"
        maxLength={160}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') setDraft(null);
        }}
        className="w-full rounded-sm border border-primary bg-sheet px-1 font-serif text-title text-ink outline-none"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setDraft(value)}
      className="group inline-flex max-w-full items-center gap-2 rounded-sm text-left decoration-rule-strong decoration-dashed underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`Tên tour: ${value} — bấm để sửa`}
    >
      <span className="truncate" title={value}>
        {value}
      </span>
      <Pencil
        aria-hidden
        className="size-4 shrink-0 text-ink-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
    </button>
  );
}
