import type { KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { SurveyCriterion, SurveyScoreValue } from '../services/survey.types';
import { SCORE_VALUES, scoreFromKey, stepScore } from '../utils/survey-form';
import { ScoreDelta } from './ScoreDelta';

interface ScoreRowProps {
  criterion: SurveyCriterion;
  score: SurveyScoreValue | null;
  previous: SurveyScoreValue | null;
  note: string;
  readOnly: boolean;
  onScore: (score: SurveyScoreValue) => void;
  onNote: (note: string) => void;
  onRemove?: () => void;
}

/** Chuyển focus sang nhóm chấm điểm của dòng trên/dưới (↑/↓ đổi tiêu chí). */
function moveFocus(from: HTMLElement, dir: -1 | 1) {
  const groups = [...document.querySelectorAll<HTMLElement>('[data-score-group]')];
  groups[groups.indexOf(from) + dir]?.focus();
}

/**
 * Dòng chấm điểm (score-row): tên + trọng số · 5 ô điểm 32px (radiogroup) · lần trước + ▲▼ · ghi chú.
 * Khi nhóm điểm có focus: phím 1–5 chấm, ←/→ đổi điểm, ↑/↓ sang tiêu chí khác (không chạy khi đang gõ ghi chú).
 */
export function ScoreRow({
  criterion,
  score,
  previous,
  note,
  readOnly,
  onScore,
  onNote,
  onRemove,
}: ScoreRowProps) {
  const labelId = `crit-${criterion.id}`;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const digit = scoreFromKey(e.key);
    if (digit !== null && !readOnly) {
      e.preventDefault();
      onScore(digit);
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !readOnly) {
      e.preventDefault();
      onScore(stepScore(score, e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(e.currentTarget, e.key === 'ArrowDown' ? 1 : -1);
    }
  };
  const delta = score !== null && previous !== null ? score - previous : null;

  return (
    <tr className="border-b border-rule last:border-b-0 focus-within:bg-primary-wash focus-within:shadow-[inset_2px_0_0_var(--primary)]">
      <th scope="row" className="px-5 py-2 text-left font-normal">
        <div className="flex items-center gap-1.5">
          <span id={labelId} className="block text-body font-semibold text-ink">
            {criterion.name}
          </span>
          {criterion.isCustom && (
            <span className="rounded-xs bg-sheet-2 px-1 py-0.5 text-caption text-ink-3">
              Tự thêm
            </span>
          )}
        </div>
        {criterion.detail && (
          <span className="block text-caption text-ink-3">{criterion.detail}</span>
        )}
        {criterion.weight ? (
          <span className="text-caption text-ink-3">Trọng số {criterion.weight}%</span>
        ) : null}
      </th>
      <td className="px-3 py-2">
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          aria-readonly={readOnly || undefined}
          tabIndex={0}
          data-score-group=""
          onKeyDown={onKeyDown}
          className="inline-flex gap-1.5 rounded-md p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {SCORE_VALUES.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={score === v}
              aria-label={`${v} điểm`}
              tabIndex={-1}
              disabled={readOnly}
              onClick={() => onScore(v)}
              className={cn(
                'size-8 rounded-md border text-table font-semibold tabular-nums transition-colors disabled:cursor-default',
                score === v
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-rule-strong bg-sheet text-ink-2 enabled:hover:bg-sheet-2',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        {previous === null ? (
          <span className="text-caption text-ink-3">—</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-table text-ink-2 tabular-nums">
            {previous}
            <ScoreDelta delta={delta} />
          </span>
        )}
      </td>
      <td className="px-5 py-2">
        <div className="flex items-center gap-2">
          {readOnly ? (
            <span className="text-table text-ink-2">{note || '—'}</span>
          ) : (
            <Input
              value={note}
              onChange={(e) => onNote(e.target.value)}
              placeholder="Thêm ghi chú…"
              aria-label={`Ghi chú ${criterion.name}`}
              className="h-8 min-w-40"
            />
          )}
          {!readOnly && onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRemove}
              className="size-8 shrink-0 text-ink-3 hover:text-danger"
              title="Xoá tiêu chí"
              aria-label={`Xoá tiêu chí ${criterion.name}`}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
