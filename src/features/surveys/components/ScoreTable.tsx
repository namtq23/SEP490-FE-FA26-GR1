import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KeyboardHint } from '@/components/common/KeyboardHint';
import { formatDate, formatNumber } from '@/lib/format';
import type { Survey, SurveyCriterion, SurveyScoreValue } from '../services/survey.types';
import { previousScoreOf, type SurveyDraft } from '../utils/survey-form';
import { VERDICT_LABELS, verdictOf } from '../utils/survey-score';
import { AddCriterionDialog } from './AddCriterionDialog';
import { ScoreRow } from './ScoreRow';

interface ScoreTableProps {
  criteria: SurveyCriterion[];
  draft: SurveyDraft;
  previous: Survey | null;
  previousScore: number | null;
  previousSurveyor?: string;
  readOnly: boolean;
  onScore: (criterionId: string, score: SurveyScoreValue) => void;
  onNote: (criterionId: string, note: string) => void;
  onAddCriterion?: (criterion: { name: string; detail?: string }) => void;
  onRemoveCriterion?: (criterionId: string) => void;
}

/** Khối "Chấm điểm các tiêu chí": bảng ScoreRow + gợi ý phím + nút thêm tiêu chí tuỳ chọn. */
export function ScoreTable({
  criteria,
  draft,
  previous,
  previousScore,
  previousSurveyor,
  readOnly,
  onScore,
  onNote,
  onAddCriterion,
  onRemoveCriterion,
}: ScoreTableProps) {
  const [openAddDialog, setOpenAddDialog] = useState(false);

  return (
    <section
      aria-labelledby="score-title"
      className="overflow-hidden rounded-xl border border-rule bg-sheet shadow-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <h2 id="score-title" className="font-serif text-section text-ink">
          Chấm điểm {criteria.length} tiêu chí
        </h2>
        {!readOnly && (
          <p className="inline-flex flex-wrap items-center gap-1.5 text-caption text-ink-3">
            <KeyboardHint keys={['1']} />–<KeyboardHint keys={['5']} /> chấm điểm ·
            <KeyboardHint keys={['↑']} />
            <KeyboardHint keys={['↓']} /> đổi tiêu chí
          </p>
        )}
      </header>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <caption className="sr-only">Điểm từng tiêu chí, thang 1–5</caption>
          <thead className="border-y border-rule-strong bg-sheet-2">
            <tr className="text-label text-ink-3">
              <th scope="col" className="px-5 py-2 text-left font-semibold">
                Tiêu chí
              </th>
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Điểm (1–5)
              </th>
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Lần trước
              </th>
              <th scope="col" className="px-5 py-2 text-left font-semibold">
                Ghi chú
              </th>
            </tr>
          </thead>
          <tbody>
            {criteria.map((c) => (
              <ScoreRow
                key={c.id}
                criterion={c}
                score={draft.scores[c.id] ?? null}
                previous={previousScoreOf(previous, c.id)}
                note={draft.notes[c.id] ?? ''}
                readOnly={readOnly}
                onScore={(s) => onScore(c.id, s)}
                onNote={(n) => onNote(c.id, n)}
                onRemove={onRemoveCriterion ? () => onRemoveCriterion(c.id) : undefined}
              />
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly && onAddCriterion && (
        <div className="border-t border-rule px-5 py-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpenAddDialog(true)}
            className="h-8 gap-1.5 px-2 text-caption font-medium text-primary hover:bg-primary-wash hover:text-primary"
          >
            <Plus className="size-3.5" />
            Thêm tiêu chí
          </Button>
        </div>
      )}
      <p className="border-t border-rule px-5 py-2.5 text-caption text-ink-3">
        {previous && previousScore !== null
          ? `Lần trước: ${formatDate(previous.surveyDate)}${previousSurveyor ? ` · ${previousSurveyor}` : ''} · ${formatNumber(previousScore, 2)} — ${VERDICT_LABELS[verdictOf(previousScore)]}`
          : 'Chưa có lần khảo sát trước để so sánh.'}
      </p>

      {onAddCriterion && (
        <AddCriterionDialog
          open={openAddDialog}
          onOpenChange={setOpenAddDialog}
          onAdd={onAddCriterion}
        />
      )}
    </section>
  );
}
