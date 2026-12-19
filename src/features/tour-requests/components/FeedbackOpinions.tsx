import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, CheckCheck, Minus, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RowMenu } from '@/components/common/RowMenu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { httpClient } from '@/lib/http-client';
import { cn } from '@/lib/utils';
import { useTourRequestAccess } from '../hooks/use-tour-requests';
import {
  ASPECT_LABELS,
  STATUS_META,
  aspectLabel,
  countByTone,
  groupOpinions,
  targetLabel,
  type OpinionGroup,
  type OpinionsResult,
  type Tone,
} from '../utils/feedback-opinions';

type Filter = Tone | 'all';
type Change = { status?: 'CONFIRMED' | 'REJECTED'; aspect?: string };
const PAGE = 6;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'neg', label: 'Chê' },
  { key: 'pos', label: 'Khen' },
  { key: 'neutral', label: 'Trung lập' },
  { key: 'all', label: 'Tất cả' },
];
const TONE_ICON = {
  neg: { Icon: ThumbsDown, className: 'bg-danger-wash text-danger', label: 'Chê' },
  pos: { Icon: ThumbsUp, className: 'bg-success-wash text-success', label: 'Khen' },
  neutral: { Icon: Minus, className: 'bg-sheet-2 text-ink-3', label: 'Trung lập' },
} as const;

/** Một thay đổi áp cho mọi ý trong nhóm (các khách nói cùng một ý). */
const BULK_LIMIT = 1000;
/** PATCH /feedback-opinions duyệt cả lô trong một giao dịch (BE giới hạn 1000 id mỗi lần). */
async function patchMany(ids: number[], { status, aspect }: Change) {
  for (let i = 0; i < ids.length; i += BULK_LIMIT)
    await httpClient.patch('/feedback-opinions', {
      ids: ids.slice(i, i + BULK_LIMIT),
      reviewStatus: status,
      aspect,
    });
}

/**
 * Ý kiến khách hàng do AI tách từ phản hồi (khen/chê theo từng dịch vụ), ý trùng của nhiều khách gộp một dòng.
 * Sale duyệt nhanh: ý đã xác nhận được ưu tiên khi hệ thống gợi ý dịch vụ cho tour sau, ý bị loại không được tính.
 */
export function FeedbackOpinions({ quotationId }: { quotationId: number }) {
  const { canWrite } = useTourRequestAccess();
  const q = useQuery({
    queryKey: ['feedback-opinions', quotationId],
    queryFn: () => httpClient.get<OpinionsResult>('/quotations/' + quotationId + '/feedback/opinions'),
    retry: false,
  });
  const review = useMutation({
    mutationFn: ({ ids, change }: { ids: number[]; change: Change }) => patchMany(ids, change),
    onSettled: () => void q.refetch(),
  });
  const groups = useMemo(() => groupOpinions(q.data), [q.data]);
  const counts = countByTone(groups);
  const [picked, setPicked] = useState<Filter | null>(null);
  const [expanded, setExpanded] = useState(false);
  const filter: Filter = picked ?? (counts.neg ? 'neg' : 'all');
  const shown = filter === 'all' ? groups : groups.filter((g) => g.tone === filter);
  const visible = expanded ? shown : shown.slice(0, PAGE);
  const autoIds = groups.flatMap((g) => g.autoIds);
  const autoGroups = groups.filter((g) => g.autoIds.length).length;

  if (q.isPending) return <Skeleton className="h-40 w-full" />;
  if (q.error)
    return (
      <p role="alert" className="text-caption text-danger">
        {q.error.message}
      </p>
    );
  if (!groups.length && !q.data.pending) return null;

  return (
    <section aria-label="Ý kiến khách hàng" className="flex flex-col gap-3 rounded-md border border-rule p-4">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-1">
          <h3 className="flex items-center gap-2 text-body font-semibold text-ink">
            Ý kiến khách hàng
            <Badge variant="violet">
              <Sparkles aria-hidden />
              AI tổng hợp
            </Badge>
          </h3>
          <p className="text-caption text-ink-3">
            AI tách phản hồi thành từng ý khen/chê theo dịch vụ, ý trùng của nhiều khách gộp một dòng. Ý được
            xác nhận sẽ được ưu tiên khi gợi ý dịch vụ cho tour sau. Loại bỏ những ý AI hiểu sai.
          </p>
        </div>
        {canWrite && autoGroups > 0 && (
          <Button
            size="sm"
            variant="outline"
            disabled={review.isPending}
            onClick={() => review.mutate({ ids: autoIds, change: { status: 'CONFIRMED' } })}
          >
            <CheckCheck aria-hidden />
            Xác nhận tất cả ({autoGroups} ý)
          </Button>
        )}
      </header>

      {q.data.pending && (
        <p role="status" className="text-caption text-ink-3">
          AI đang đọc phản hồi mới…
        </p>
      )}

      {groups.length > 0 && (
        <div role="group" aria-label="Lọc ý kiến" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Button
              key={f.key}
              size="sm"
              variant={filter === f.key ? 'secondary' : 'ghost'}
              aria-pressed={filter === f.key}
              onClick={() => {
                setPicked(f.key);
                setExpanded(false);
              }}
            >
              {f.label}
              <span className="text-ink-3 tabular-nums">{counts[f.key]}</span>
            </Button>
          ))}
        </div>
      )}

      <ul className="flex flex-col divide-y divide-rule">
        {visible.map((g) => (
          <OpinionRow
            key={g.key}
            g={g}
            canWrite={canWrite}
            busy={review.isPending}
            onChange={(change) => review.mutate({ ids: g.ids, change })}
          />
        ))}
        {!shown.length && groups.length > 0 && (
          <li className="py-3 text-caption text-ink-3">Không có ý nào trong mục này.</li>
        )}
      </ul>

      {shown.length > PAGE && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Thu gọn' : `Xem thêm ${shown.length - PAGE} ý`}
        </Button>
      )}
      {review.error && (
        <p role="alert" className="text-caption text-danger">
          {review.error.message}
        </p>
      )}
    </section>
  );
}

function OpinionRow({
  g,
  canWrite,
  busy,
  onChange,
}: {
  g: OpinionGroup;
  canWrite: boolean;
  busy: boolean;
  onChange: (change: Change) => void;
}) {
  const tone = TONE_ICON[g.tone];
  const status = STATUS_META[g.status];
  const name = targetLabel(g.target);
  const what = `${name} – ${aspectLabel(g.aspect)}`;
  const people = g.feedbackIds.length;
  return (
    <li className={cn('flex items-start gap-3 py-2.5', g.status === 'REJECTED' && 'opacity-55')}>
      <span
        className={cn('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full', tone.className)}
        title={tone.label}
      >
        <tone.Icon aria-hidden className="size-3.5" />
        <span className="sr-only">{tone.label}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body">
          <span className="font-medium text-ink">{name}</span>
          <Badge variant="neutral">{aspectLabel(g.aspect)}</Badge>
          {people > 1 && (
            <span className="text-caption text-ink-3" title={'Phản hồi #' + g.feedbackIds.join(', #')}>
              {people} khách nhắc tới
            </span>
          )}
        </p>
        <p className="text-caption text-ink-3">
          {g.quotes.length ? (
            <>
              <q className="text-ink-2">{g.quotes[0]}</q>
              {g.quotes.length > 1 && ` (+${g.quotes.length - 1} cách nói khác)`}
            </>
          ) : (
            'Từ điểm chấm sao của khách'
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Badge variant={status.variant}>{status.label}</Badge>
        {canWrite && g.status !== 'CONFIRMED' && g.status !== 'REJECTED' && (
          <>
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={busy}
              aria-label={`Xác nhận ý: ${what}`}
              title="Xác nhận"
              onClick={() => onChange({ status: 'CONFIRMED' })}
            >
              <Check aria-hidden className="text-success" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={busy}
              aria-label={`Loại ý: ${what}`}
              title="Loại (AI hiểu sai)"
              onClick={() => onChange({ status: 'REJECTED' })}
            >
              <X aria-hidden className="text-danger" />
            </Button>
          </>
        )}
        {canWrite && (
          <RowMenu
            label={`Thao tác với ý: ${what}`}
            items={[
              {
                key: 'confirm',
                label: 'Xác nhận',
                icon: Check,
                hidden: g.status === 'CONFIRMED',
                disabled: busy,
                onSelect: () => onChange({ status: 'CONFIRMED' }),
              },
              {
                key: 'reject',
                label: 'Loại ý này',
                icon: X,
                hidden: g.status === 'REJECTED',
                disabled: busy,
                onSelect: () => onChange({ status: 'REJECTED' }),
              },
              {
                key: 'aspect',
                label: 'Đổi khía cạnh',
                separatorBefore: true,
                disabled: busy,
                submenu: Object.entries(ASPECT_LABELS)
                  .filter(([key]) => key !== g.aspect)
                  .map(([key, label]) => ({ key, label, onSelect: () => onChange({ aspect: key }) })),
              },
            ]}
          />
        )}
      </div>
    </li>
  );
}
