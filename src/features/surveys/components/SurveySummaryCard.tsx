import { Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatNumber } from '@/lib/format';
import type { SurveySummary } from '../utils/survey-form';
import { ScoreDelta } from './ScoreDelta';

interface SurveySummaryCardProps {
  summary: SurveySummary;
  /** Nút Nộp / Lưu nháp (chỉ khi người khảo sát đang sửa nháp). */
  actions?: {
    onSubmit: () => void;
    onSaveDraft: () => void;
    blocker: string | null;
    busy: boolean;
    reviewerNote?: string;
  };
  /** Khối dưới thẻ: nhận xét của Quản lý, ô nhận xét. */
  children?: ReactNode;
}

const THRESHOLDS = [
  { verdict: 'recommended', range: '≥ 4,00' },
  { verdict: 'conditional', range: '3,00 – 3,99' },
  { verdict: 'not_recommended', range: '< 3,00' },
] as const;

/** Thẻ tóm tắt dính phải (300px): điểm có trọng số figure-lg, kết luận, ▲▼, đã chấm x/8, ngưỡng, Nộp phiếu. */
export function SurveySummaryCard({ summary, actions, children }: SurveySummaryCardProps) {
  return (
    <aside aria-label="Tóm tắt phiếu" className="flex flex-col gap-4 xl:sticky xl:top-4">
      <section
        className="flex flex-col gap-3 rounded-xl border border-rule bg-sheet p-5 shadow-card"
        aria-live="polite"
      >
        <span className="text-label text-ink-3">Điểm có trọng số</span>
        <span className="font-serif text-figure text-ink tabular-nums">
          {summary.score === null ? '—' : formatNumber(summary.score, 2)}
          <span className="ml-1 font-sans text-caption text-ink-3">/5</span>
        </span>
        {summary.verdict ? (
          <StatusBadge entity="surveyVerdict" status={summary.verdict} />
        ) : (
          <span className="text-caption text-ink-3">Chấm điểm để xem kết luận</span>
        )}
        {summary.previousScore !== null && (
          <span className="inline-flex items-center gap-1.5 text-caption text-ink-2">
            <ScoreDelta delta={summary.delta} decimals={2} />
            so với lần trước ({formatNumber(summary.previousScore, 2)})
          </span>
        )}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-table">
            <span className="text-ink-2">Đã chấm</span>
            <span className="font-semibold text-ink tabular-nums">
              {summary.scored}/{summary.total} tiêu chí
            </span>
          </div>
          <progress
            value={summary.scored}
            max={summary.total}
            aria-label={`Đã chấm ${summary.scored}/${summary.total} tiêu chí`}
            className="h-1 w-full appearance-none overflow-hidden rounded-full bg-sheet-2 [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-sheet-2 [&::-webkit-progress-value]:bg-primary"
          />
        </div>
        <div className="flex flex-col gap-2 border-t border-rule pt-3">
          <span className="text-label text-ink-3">Ngưỡng kết luận</span>
          {THRESHOLDS.map((t) => (
            <div key={t.verdict} className="flex items-center justify-between gap-2">
              <StatusBadge entity="surveyVerdict" status={t.verdict} />
              <span className="text-caption text-ink-2 tabular-nums">{t.range}</span>
            </div>
          ))}
        </div>
        {actions && (
          <div className="flex flex-col gap-2 border-t border-rule pt-3">
            <Tooltip>
              <TooltipTrigger asChild>
                {/* Nút vô hiệu không nhận hover — bọc span để tooltip lý do vẫn hiện. */}
                <span tabIndex={actions.blocker ? 0 : -1} className="block">
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={actions.onSubmit}
                    disabled={!!actions.blocker || actions.busy}
                  >
                    <Send aria-hidden />
                    Nộp phiếu
                  </Button>
                </span>
              </TooltipTrigger>
              {actions.blocker && <TooltipContent>{actions.blocker}</TooltipContent>}
            </Tooltip>
            <Button
              variant="outline"
              className="w-full"
              onClick={actions.onSaveDraft}
              disabled={actions.busy}
            >
              Lưu nháp
            </Button>
            <p className="text-caption text-ink-3">
              {actions.blocker ? `${actions.blocker}. ` : ''}Sau khi nộp, phiếu chỉ đọc và chuyển{' '}
              {actions.reviewerNote} nhận xét.
            </p>
          </div>
        )}
      </section>
      {children}
    </aside>
  );
}
