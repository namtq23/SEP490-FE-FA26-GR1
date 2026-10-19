import { useEffect, useRef } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { CommitMove, EditingState } from '../../hooks/use-matrix-controller';

interface CellEditorProps {
  editing: EditingState;
  label: string;
  onChange: (text: string) => void;
  onCommit: (move: CommitMove) => void;
  onCancel: () => void;
}

/** Ô đang sửa: input trong ô. Enter → lưu + xuống · Tab → lưu + sang phải · Esc → trả giá cũ. */
export function CellEditor({ editing, label, onChange, onCommit, onCancel }: CellEditorProps) {
  const ref = useRef<HTMLInputElement>(null);
  const errorId = `cell-error-${editing.pos.row}-${editing.pos.col}`;

  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    input.focus();
    if (editing.selectAll) input.select();
    else input.setSelectionRange(input.value.length, input.value.length);
    // Chỉ chạy khi mở ô sửa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing.pos.row, editing.pos.col]);

  return (
    <Tooltip open={!!editing.error}>
      <TooltipTrigger asChild>
        <input
          ref={ref}
          value={editing.text}
          inputMode="decimal"
          aria-label={`Sửa giá ${label}`}
          aria-invalid={!!editing.error}
          aria-describedby={editing.error ? errorId : undefined}
          className="h-full min-h-matrix-cell w-full bg-transparent px-2 text-right text-table-dense font-semibold text-ink tabular-nums outline-none"
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => onCommit('none')}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              onCommit('down');
            } else if (e.key === 'Tab') {
              e.preventDefault();
              onCommit(e.shiftKey ? 'left' : 'right');
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onCancel();
            }
          }}
        />
      </TooltipTrigger>
      <TooltipContent id={errorId} side="bottom">
        {editing.error}
      </TooltipContent>
    </Tooltip>
  );
}
