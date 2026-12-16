import { useMutation, useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { httpClient } from '@/lib/http-client';
import { TAG_STATUS, tagLabel, type ServiceTag } from './market-insights';

/** Nhãn dịch vụ (ăn chay, halal, nhiều hải sản…): duyệt / loại nhãn gợi ý. */
export function ServiceTagList({
  id,
  targetType,
  canEdit,
}: {
  id: number;
  targetType: string;
  canEdit: boolean;
}) {
  const tags = useQuery({
    queryKey: ['service-tags', targetType, id],
    queryFn: () => httpClient.get<ServiceTag[]>('/service-tags', { targetType, targetId: id }),
    retry: false,
  });
  const review = useMutation({
    mutationFn: ({ tagId, status }: { tagId: number; status: string }) =>
      httpClient.patch('/service-tags/' + tagId, { status }),
    onSuccess: () => void tags.refetch(),
  });
  const suggest = useMutation({
    mutationFn: () => httpClient.post('/ai/service-tags/suggest', { targetType, targetIds: [id] }),
    onSuccess: () => void tags.refetch(),
  });
  const error = tags.error ?? review.error ?? suggest.error;
  return (
    <section aria-label="Nhãn dịch vụ" className="mt-5">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold text-ink">Nhãn dịch vụ</h4>
        {canEdit && targetType === 'RESTAURANT' && (
          <Button size="sm" variant="outline" disabled={suggest.isPending} onClick={() => suggest.mutate()}>
            {suggest.isPending ? 'Đang gợi ý…' : 'Gợi ý nhãn từ menu'}
          </Button>
        )}
      </header>
      {tags.data?.length === 0 && <p className="text-table text-ink-3">Chưa có nhãn.</p>}
      <ul className="flex flex-wrap gap-2">
        {tags.data?.map((t) => {
          const status = TAG_STATUS[t.status] ?? { label: t.status, variant: 'muted' as const };
          return (
            <li
              key={t.id}
              title={t.evidence ?? undefined}
              className="flex items-center gap-2 rounded-lg border border-rule bg-sheet px-3 py-1.5"
            >
              <span
                className={
                  t.status === 'REJECTED' ? 'text-table text-ink-3 line-through' : 'text-table text-ink'
                }
              >
                {tagLabel(t.tag)}
              </span>
              <Badge variant={status.variant}>{status.label}</Badge>
              {canEdit && t.status === 'SUGGESTED' && (
                <>
                  <Button
                    size="xs"
                    variant="outline"
                    aria-label={'Duyệt nhãn ' + tagLabel(t.tag)}
                    disabled={review.isPending}
                    onClick={() => review.mutate({ tagId: t.id, status: 'CONFIRMED' })}
                  >
                    Duyệt
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    aria-label={'Loại nhãn ' + tagLabel(t.tag)}
                    disabled={review.isPending}
                    onClick={() => review.mutate({ tagId: t.id, status: 'REJECTED' })}
                  >
                    Loại
                  </Button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-table text-danger">
          {error.message}
        </p>
      )}
    </section>
  );
}
