import { MessageSquareText, RotateCcw, SendHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useAskDocuments } from '../hooks/use-ask-documents';
import type { AskScope } from '../services/ai-qa.types';
import { AskTurnView } from './AskTurnView';

/** Một điều kiện phạm vi hiển thị dạng chip, bỏ được (spec BE-AQA §9). */
export interface ScopeChip {
  key: keyof AskScope;
  label: string;
}

export interface AskDocumentsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Phạm vi điền sẵn theo nơi mở (báo giá, NCC, yêu cầu tour). */
  scope: AskScope;
  chips: ScopeChip[];
}

const EXAMPLES = [
  'Có phụ thu bắt buộc đêm 24/12 không?',
  'Trẻ em dưới 6 tuổi ở chung phòng có tính phí không?',
  'Huỷ phòng miễn phí trước bao nhiêu ngày?',
];

/**
 * Ngăn "Hỏi tài liệu" (UC-AI-02): hỏi về hợp đồng, điều kiện giá, visa, đánh giá NCC; câu trả lời có số trích
 * dẫn, bấm vào thì mở tài liệu gốc ở đúng trang. Không streaming (GĐ1): hiện trạng thái đang tìm.
 */
export function AskDocumentsSheet({ open, onOpenChange, scope, chips }: AskDocumentsSheetProps) {
  const [removed, setRemoved] = useState<Set<keyof AskScope>>(new Set());
  const activeScope = useMemo(() => {
    const s: AskScope = { ...scope };
    for (const k of removed) delete s[k];
    return s;
  }, [scope, removed]);
  const qa = useAskDocuments(activeScope);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const { reset } = qa;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [qa.turns]);

  const submit = (text = draft) => {
    if (qa.send(text)) setDraft('');
  };
  const dropChip = (key: keyof AskScope) => {
    setRemoved((prev) => new Set(prev).add(key));
    reset(); // đổi phạm vi → hội thoại mới
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="drawer" className="gap-0" aria-describedby="ask-docs-desc">
        <SheetHeader className="border-b border-rule px-5 pr-12">
          <SheetTitle className="flex items-center gap-2 font-serif text-section text-ink">
            <MessageSquareText aria-hidden className="size-5 text-primary-ink" />
            Hỏi tài liệu
          </SheetTitle>
          <SheetDescription id="ask-docs-desc" className="text-caption text-ink-3">
            Trả lời từ hợp đồng, điều kiện giá, Kho giá, visa và khảo sát đã lưu — mỗi ý có nguồn để kiểm.
          </SheetDescription>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {chips
              .filter((c) => !removed.has(c.key))
              .map((c) => (
                <span
                  key={c.key}
                  className="inline-flex items-center gap-1 rounded-sm bg-sheet-2 py-0.5 pr-1 pl-2 text-caption text-ink-2"
                >
                  {c.label}
                  <button
                    type="button"
                    className="rounded-xs p-0.5 text-ink-3 hover:bg-rule hover:text-ink"
                    aria-label={`Bỏ phạm vi ${c.label}`}
                    onClick={() => dropChip(c.key)}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            {chips.every((c) => removed.has(c.key)) && (
              <span className="text-caption text-ink-3">Phạm vi: toàn bộ tài liệu bạn được xem</span>
            )}
            {qa.turns.length > 0 && (
              <Button variant="ghost" size="sm" className="ml-auto h-6 px-1.5" onClick={reset}>
                <RotateCcw aria-hidden />
                Hội thoại mới
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
          {qa.turns.length === 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-body text-ink-2">Gợi ý câu hỏi:</p>
              {EXAMPLES.map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  size="sm"
                  className="h-auto justify-start py-1.5 text-left whitespace-normal"
                  onClick={() => submit(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {qa.turns.map((t) => (
                <AskTurnView
                  key={t.key}
                  turn={t}
                  onRetry={() => qa.retry(t)}
                  onRate={(rating, comment) =>
                    t.result && qa.rate.mutate({ key: t.key, messageId: t.result.messageId, rating, comment })
                  }
                  ratePending={qa.rate.isPending}
                  onOpen={(c) => qa.open.mutate(c)}
                  openPending={qa.open.isPending}
                  onFollowUp={(q) => submit(q)}
                />
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <form
          className="flex items-end gap-2 border-t border-rule px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Textarea
            value={draft}
            rows={2}
            maxLength={1000}
            placeholder="Hỏi về điều kiện hợp đồng, huỷ phòng, trẻ em, visa, đánh giá NCC…"
            aria-label="Câu hỏi"
            className="min-h-0 resize-none"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <Button type="submit" disabled={qa.pending || draft.trim().length < 3} aria-label="Gửi câu hỏi">
            <SendHorizontal aria-hidden />
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
