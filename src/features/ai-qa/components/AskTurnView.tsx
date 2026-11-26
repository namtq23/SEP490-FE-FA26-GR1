import { ExternalLink, ScanText, TriangleAlert } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AskCitation, Rating } from '../services/ai-qa.types';
import type { AskTurn } from '../hooks/use-ask-documents';
import { answerParts, citationTitle, warningTexts } from '../utils/answer';
import { AskRating } from './AskRating';

export interface AskTurnViewProps {
  turn: AskTurn;
  onRetry: () => void;
  onRate: (rating: Rating, comment?: string) => void;
  ratePending: boolean;
  onOpen: (c: AskCitation) => void;
  openPending: boolean;
  onFollowUp: (q: string) => void;
}

/** Một lượt hỏi – đáp: câu hỏi, câu trả lời có [n] bấm được, danh sách nguồn, 👍/👎 và câu hỏi gợi ý. */
export function AskTurnView({
  turn,
  onRetry,
  onRate,
  ratePending,
  onOpen,
  openPending,
  onFollowUp,
}: AskTurnViewProps) {
  const r = turn.result;
  const citeByN = new Map((r?.citations ?? []).map((c) => [c.n, c]));

  return (
    <article className="flex flex-col gap-3" aria-label={`Câu hỏi: ${turn.question}`}>
      <p className="self-end rounded-md bg-primary-wash px-3 py-2 text-body text-ink">{turn.question}</p>

      {turn.status === 'pending' && (
        <div className="flex flex-col gap-2" aria-busy="true">
          <p className="text-caption text-ink-3">Đang tìm trong hợp đồng, điều kiện giá và ghi chú…</p>
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      )}

      {turn.status === 'error' && (
        <Banner
          variant="danger"
          title="Chưa trả lời được"
          detail={turn.error}
          action={
            <Button variant="outline" size="sm" onClick={onRetry}>
              Hỏi lại
            </Button>
          }
        />
      )}

      {r && turn.status === 'done' && (
        <div className="flex flex-col gap-3">
          {r.notFound ? (
            <Banner variant="info" title="Không có trong tài liệu đã lưu" detail={r.answer} />
          ) : (
            <p
              className={cn(
                'text-body leading-relaxed',
                r.intent === 'OUT_OF_SCOPE' ? 'text-ink-3' : 'text-ink',
              )}
            >
              {answerParts(r.answer, r.citations).map((p, i) =>
                p.kind === 'text' ? (
                  <span key={i}>{p.text}</span>
                ) : (
                  <button
                    key={i}
                    type="button"
                    className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-sm bg-primary-wash px-1 align-baseline font-mono text-mono text-primary-ink hover:bg-primary/20"
                    title={citeByN.get(p.n)?.title}
                    disabled={openPending}
                    onClick={() => onOpen(citeByN.get(p.n)!)}
                  >
                    {p.n}
                  </button>
                ),
              )}
            </p>
          )}

          {warningTexts(r).map((w) => (
            <p key={w} className="flex items-start gap-1.5 text-caption text-gold-ink">
              <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {w}
            </p>
          ))}

          {r.citations.length > 0 && (
            <ol className="flex flex-col gap-2 border-l-2 border-rule pl-3">
              {r.citations.map((c) => (
                <li key={c.n} className="text-caption text-ink-2">
                  <div className="flex items-start justify-between gap-2">
                    <span>
                      <span className="font-mono text-ink">[{c.n}]</span> {citationTitle(c)}
                      {c.page ? ` · trang ${c.page}` : ''}
                      {c.validTo ? ` · hiệu lực đến ${formatDate(c.validTo)}` : ''}
                      {c.ocr && (
                        <span className="ml-1 inline-flex items-center gap-0.5 text-ink-3">
                          <ScanText aria-hidden className="size-3" /> bản scan
                        </span>
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 shrink-0 px-1.5"
                      disabled={openPending}
                      onClick={() => onOpen(c)}
                    >
                      <ExternalLink aria-hidden />
                      Mở
                    </Button>
                  </div>
                  {c.quote && <q className="mt-0.5 block text-ink-3 italic">{c.quote}</q>}
                </li>
              ))}
            </ol>
          )}

          {r.notFound && r.suggestContact && !r.answer.includes(r.suggestContact.departmentName) && (
            <p className="text-caption text-ink-2">
              Người nên hỏi: nhân viên giá bộ phận{' '}
              <span className="font-medium text-ink">{r.suggestContact.departmentName}</span>.
            </p>
          )}

          {r.intent !== 'OUT_OF_SCOPE' && (
            <AskRating rating={turn.rating ?? null} pending={ratePending} onRate={onRate} />
          )}

          {r.followUps.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {r.followUps.map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  size="sm"
                  className="h-auto py-1 text-left whitespace-normal"
                  onClick={() => onFollowUp(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
