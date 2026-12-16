import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { aspectLabel } from '@/features/tour-requests/utils/feedback-aspect';
import { cn } from '@/lib/utils';
import {
  CONFIDENCE_LABEL,
  percent,
  toneOf,
  uniqueQuotes,
  type AspectGroup,
  type Tone,
} from './market-insights';

const TONE_TEXT: Record<Tone, string> = { good: 'text-success', bad: 'text-danger', mixed: 'text-ink-2' };
const TONE_BAR: Record<Tone, string> = { good: 'bg-success', bad: 'bg-danger', mixed: 'bg-ink-3' };
const VISIBLE_QUOTES = 2;

/** Độ dài nửa thanh theo bậc 10% điểm (lớp tĩnh để Tailwind sinh được, không dùng inline style). */
const HALF_WIDTH = [
  'w-0',
  'w-[5%]',
  'w-[10%]',
  'w-[15%]',
  'w-[20%]',
  'w-[25%]',
  'w-[30%]',
  'w-[35%]',
  'w-[40%]',
  'w-[45%]',
  'w-[50%]',
];

/** Thanh điểm hai chiều: giữa là 0, sang phải là khen, sang trái là chê. */
export function ScoreBar({ score }: { score: number }) {
  const step = Math.round(Math.min(Math.abs(score), 1) * 10);
  return (
    <span aria-hidden className="relative block h-1.5 w-20 rounded-full bg-sheet-2">
      <span className="absolute inset-y-0 left-1/2 w-px bg-rule-strong" />
      <span
        className={cn(
          'absolute inset-y-0 rounded-full',
          score >= 0 ? 'left-1/2' : 'right-1/2',
          HALF_WIDTH[step],
          TONE_BAR[toneOf(score)],
        )}
      />
    </span>
  );
}

/** Một khía cạnh: bảng điểm theo thị trường, rồi vài câu khách nói. */
export function InsightAspectCard({ group }: { group: AspectGroup }) {
  const quotes = uniqueQuotes(group.rows);
  const shown = quotes.slice(0, VISIBLE_QUOTES);
  const hidden = quotes.slice(VISIBLE_QUOTES);
  return (
    <section aria-label={aspectLabel(group.aspect)} className="rounded-lg border border-rule bg-sheet p-4">
      <header className="mb-2 flex items-baseline justify-between gap-2">
        <h4 className="font-semibold text-ink">{aspectLabel(group.aspect)}</h4>
        <span className="text-caption text-ink-3">{group.rows.length} thị trường</span>
      </header>
      <table className="w-full text-table">
        <thead className="sr-only">
          <tr>
            <th>Thị trường</th>
            <th>Điểm</th>
            <th>Số đoàn</th>
            <th>Độ tin cậy</th>
          </tr>
        </thead>
        <tbody>
          {group.rows.map((r) => (
            <tr key={r.marketSegment.id} className="border-b border-rule last:border-b-0">
              <td className="py-1.5 pr-2 text-ink">{r.marketSegment.name}</td>
              <td className="py-1.5 pr-2">
                <span className="flex items-center gap-2">
                  <ScoreBar score={r.score} />
                  <span
                    className={cn('w-12 text-right font-medium tabular-nums', TONE_TEXT[toneOf(r.score)])}
                  >
                    {percent(r.score)}
                  </span>
                </span>
              </td>
              <td className="py-1.5 pr-2 text-right whitespace-nowrap text-ink-3 tabular-nums">
                {r.groupCount} đoàn
              </td>
              <td className="py-1.5 text-right">
                <Badge variant={r.confidence === 'WEAK' ? 'muted' : 'neutral'}>
                  {CONFIDENCE_LABEL[r.confidence] ?? r.confidence}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {quotes.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {shown.map((q) => (
            <QuoteLine key={q.feedbackId} q={q} />
          ))}
          {hidden.length > 0 && (
            <details>
              <summary className="cursor-pointer text-caption text-ink-3">
                +{hidden.length} câu khách nói khác
              </summary>
              <div className="mt-1.5 space-y-1.5">
                {hidden.map((q) => (
                  <QuoteLine key={q.feedbackId} q={q} />
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </section>
  );
}

function QuoteLine({ q }: { q: ReturnType<typeof uniqueQuotes>[number] }) {
  const text = q.quoteVi ?? q.quote;
  return (
    <blockquote
      className={cn(
        'border-l-2 pl-2.5 text-table',
        q.tone === 'bad' ? 'border-danger' : q.tone === 'good' ? 'border-success' : 'border-rule-strong',
      )}
    >
      <Link
        className="text-ink-2 italic hover:underline"
        title={`Phản hồi #${q.feedbackId}`}
        to={'/quotes/' + q.quotationId + '/feedback'}
      >
        “{text}”
      </Link>
      <span className="ml-1 text-caption text-ink-3">· {q.market}</span>
    </blockquote>
  );
}
