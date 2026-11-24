import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { SaveIndicator } from '@/components/common/SaveIndicator';
import { StatusStamp } from '@/components/common/StatusBadge';
import { today } from '@/lib/clock';
import { formatDate } from '@/lib/format';
import { useAutosave } from '../hooks/use-autosave';
import { useSurveyDraft } from '../hooks/use-survey-draft';
import { useSubmitSurvey, useSurveyAutosaveMutation } from '../hooks/use-surveys';
import type { Survey, SurveyCriterion } from '../services/survey.types';
import {
  draftToInput,
  submitBlocker,
  summarize,
  surveyDateError,
  type SurveyDraft,
} from '../utils/survey-form';
import { GeneralNoteCard, SurveyDateField } from './SurveyFields';
import { ScoreTable } from './ScoreTable';
import { SurveyStatusBanner } from './SurveyStatusBanner';
import { SurveySummaryCard } from './SurveySummaryCard';

export interface SurveyWorkspaceProps {
  supplierId: string;
  supplierName: string;
  /** "Khách sạn 4★ · Đà Nẵng". */
  supplierMeta: string;
  criteria: SurveyCriterion[];
  previous: Survey | null;
  previousSurveyor?: string;
  /** Phiếu đã lưu; bỏ trống = phiếu mới (tạo ở lần lưu đầu). */
  survey?: Survey;
  surveyorName: string;
  reviewerName?: string;
  /** Người khảo sát được sửa phiếu Nháp. */
  canEdit: boolean;
  /** Quản lý được nhận xét phiếu Đã nộp. */
  canReview: boolean;
  initialDraft: SurveyDraft;
  initiallyDirty?: boolean;
  /** Phiếu mới vừa được tạo (lần lưu đầu) — trang mới chuyển sang URL của phiếu. */
  onCreated?: (survey: Survey, latest: { draft: SurveyDraft; dirty: boolean }) => void;
}

/** Phiếu khảo sát KS (S09): ScoreRow, tiêu chí tuỳ biến, ghi chú, thẻ tóm tắt dính; tự lưu nháp; Nháp → Đã nộp → Đã nhận xét. */
export function SurveyWorkspace(props: SurveyWorkspaceProps) {
  const { supplierId, previous, survey, canEdit } = props;
  const [activeCriteria, setActiveCriteria] = useState<SurveyCriterion[]>(props.criteria);
  const day = today();
  const { draft, dirty, update, beginSave } = useSurveyDraft(props.initialDraft, props.initiallyDirty);
  const editable = (canEdit && (!survey || survey.status === 'draft')) || props.canReview;
  const dateError = surveyDateError(draft.surveyDate, day);
  const summary = summarize(draft, activeCriteria, previous);
  const blocker = submitBlocker(summary, dateError);
  const idRef = useRef(survey?.id);
  const deferCreated = useRef(false);
  // Lưu nốt khi rời trang có thể tạo phiếu sau khi màn đã đóng — khi đó không điều hướng lại.
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  const latest = useRef({ draft, dirty });
  latest.current = { draft, dirty };
  const autosave = useSurveyAutosaveMutation();
  const submitMutation = useSubmitSurvey();
  const { onCreated } = props;

  const handleAddCriterion = (item: { name: string; detail?: string }) => {
    const newId = `crit-custom-${Date.now()}`;
    const newCriterion: SurveyCriterion = {
      id: newId,
      code: `CUSTOM_${activeCriteria.length + 1}`,
      name: item.name,
      detail: item.detail,
      sortOrder: 100 + activeCriteria.length,
      isCustom: true,
    };
    setActiveCriteria((prev) => [...prev, newCriterion]);
    update((d) => ({
      ...d,
      scores: { ...d.scores, [newId]: null },
      notes: { ...d.notes, [newId]: '' },
    }));
  };

  const handleRemoveCriterion = (criterionId: string) => {
    setActiveCriteria((prev) => prev.filter((c) => c.id !== criterionId));
    update((d) => {
      const nextScores = { ...d.scores };
      const nextNotes = { ...d.notes };
      delete nextScores[criterionId];
      delete nextNotes[criterionId];
      return {
        ...d,
        scores: nextScores,
        notes: nextNotes,
      };
    });
  };

  const { status, savedAt, saveNow } = useAutosave({
    value: draft,
    dirty,
    enabled: editable && !dateError,
    // "Đã lưu lúc …" chỉ khi lần lưu cuối là hôm nay (giờ không kèm ngày).
    initialSavedAt:
      survey && new Date(survey.updatedAt).toDateString() === new Date().toDateString()
        ? survey.updatedAt
        : undefined,
    save: async (value) => {
      const done = beginSave();
      const saved = await autosave.mutateAsync({
        id: idRef.current,
        input: draftToInput(value, supplierId, activeCriteria),
      });
      done();
      if (!idRef.current) {
        idRef.current = saved.id;
        if (!deferCreated.current && mounted.current) onCreated?.(saved, latest.current);
      }
    },
  });

  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editable, saveNow]);

  const submit = async () => {
    deferCreated.current = true;
    if (dirty || !idRef.current) await saveNow();
    const id = idRef.current;
    if (!id) return;
    submitMutation.mutate(id, {
      onSuccess: (s) => onCreated?.(s, { draft: latest.current.draft, dirty: false }),
    });
  };

  const prevDate = previous ? ` · Lần trước ${formatDate(previous.surveyDate)}` : '';
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={`Phiếu khảo sát — ${props.supplierName}`}
        status={<StatusStamp entity="survey" status={survey?.status ?? 'draft'} />}
        statusPlacement="title"
        description={`Người khảo sát ${props.surveyorName} · Ngày khảo sát ${formatDate(draft.surveyDate)}${prevDate} · ${props.supplierMeta}`}
        actions={
          editable && <SaveIndicator state={status} savedAt={savedAt} onRetry={() => void saveNow()} />
        }
      >
        <SurveyStatusBanner
          survey={survey}
          surveyorName={props.surveyorName}
          reviewerName={props.reviewerName}
          canEdit={canEdit}
        />
      </PageHeader>
      <div className="grid items-start gap-section-gap xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {editable && (
            <SurveyDateField
              value={draft.surveyDate}
              max={day}
              error={dateError}
              onChange={(surveyDate) => update((d) => ({ ...d, surveyDate }))}
            />
          )}
          <ScoreTable
            criteria={activeCriteria}
            draft={draft}
            previous={previous}
            previousScore={summary.previousScore}
            previousSurveyor={props.previousSurveyor}
            readOnly={!editable}
            onScore={(id, score) => update((d) => ({ ...d, scores: { ...d.scores, [id]: score } }))}
            onNote={(id, note) => update((d) => ({ ...d, notes: { ...d.notes, [id]: note } }))}
            onAddCriterion={editable ? handleAddCriterion : undefined}
            onRemoveCriterion={editable ? handleRemoveCriterion : undefined}
          />
          <GeneralNoteCard
            value={draft.generalNote}
            editable={editable}
            onChange={(generalNote) => update((d) => ({ ...d, generalNote }))}
          />
        </div>
        <SurveySummaryCard
          summary={summary}
          actions={
            editable
              ? {
                  onSubmit: () => void submit(),
                  onSaveDraft: () => void saveNow(),
                  blocker,
                  busy: submitMutation.isPending || status === 'saving',
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}
