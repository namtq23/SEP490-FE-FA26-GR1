import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { httpClient } from '@/lib/http-client';
interface Tag {
  id: number;
  tag: string;
  source: string;
  status: string;
  evidence: string | null;
}
interface Insight {
  marketSegment: { id: number; name: string };
  aspect: string;
  score: number;
  groupCount: number;
  confidence: string;
  quotes: { feedbackId: number; quotationId: number; quote: string; quoteVi: string | null }[];
}
const resourceTypes: Record<string, { path: string; target: string }> = {
  hotel: { path: 'hotels', target: 'HOTEL' },
  restaurant: { path: 'restaurants', target: 'RESTAURANT' },
  attraction: { path: 'attractions', target: 'ATTRACTION' },
};
function EntityInsights({
  id,
  name,
  targetType,
  canEdit,
}: {
  id: number;
  name: string;
  targetType: string;
  canEdit: boolean;
}) {
  const insights = useQuery({
    queryKey: ['market-insights', targetType, id],
    queryFn: () => httpClient.get<{ items: Insight[] }>('/market-insights', { targetType, targetId: id }),
    retry: false,
  });
  const tags = useQuery({
    queryKey: ['service-tags', targetType, id],
    queryFn: () => httpClient.get<Tag[]>('/service-tags', { targetType, targetId: id }),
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
  return (
    <article className="rounded border p-4">
      <h3>{name}</h3>
      {insights.isPending && <p>Đang tải phản hồi theo thị trường…</p>}
      {insights.error && <p role="alert">{insights.error.message}</p>}
      {insights.data?.items.length === 0 && <p>Chưa đủ phản hồi để tổng hợp.</p>}
      {insights.data?.items.map((r, i) => (
        <div key={i}>
          <p>
            {r.marketSegment.name} · {r.aspect} · {r.groupCount} đoàn · {r.confidence} ·{' '}
            {Math.round(r.score * 100)}%
          </p>
          {r.quotes.map((q) => (
            <p key={q.feedbackId}>
              <Link className="underline" to={'/quotes/' + q.quotationId + '/feedback'}>
                {q.quoteVi ?? q.quote} [#{q.feedbackId}]
              </Link>
            </p>
          ))}
        </div>
      ))}
      <h4>Nhãn dịch vụ</h4>
      {tags.data?.map((t) => (
        <div key={t.id}>
          <p>
            {t.tag} · {t.status} · {t.evidence}
          </p>
          {canEdit && t.status === 'SUGGESTED' && (
            <>
              <Button
                variant="outline"
                disabled={review.isPending}
                onClick={() => review.mutate({ tagId: t.id, status: 'CONFIRMED' })}
              >
                Duyệt nhãn
              </Button>
              <Button
                variant="outline"
                disabled={review.isPending}
                onClick={() => review.mutate({ tagId: t.id, status: 'REJECTED' })}
              >
                Loại nhãn
              </Button>
            </>
          )}
        </div>
      ))}
      {tags.error && <p role="alert">{tags.error.message}</p>}
      {canEdit && targetType === 'RESTAURANT' && (
        <Button variant="outline" disabled={suggest.isPending} onClick={() => suggest.mutate()}>
          Gợi ý nhãn từ menu
        </Button>
      )}
      {(review.error || suggest.error) && <p role="alert">{(review.error ?? suggest.error)?.message}</p>}
    </article>
  );
}
export function MarketInsightsTab({
  supplierId,
  type,
  canEdit,
}: {
  supplierId: string;
  type: string;
  canEdit: boolean;
}) {
  const kind = resourceTypes[type];
  const resources = useQuery({
    queryKey: ['supplier-market-resources', supplierId, type],
    enabled: !!kind,
    queryFn: () =>
      httpClient.get<{ id: number; name: string }[]>('/suppliers/' + supplierId + '/' + kind.path),
    retry: false,
  });
  if (!kind) return <p>Chưa có tổng hợp cho loại nhà cung cấp này.</p>;
  return (
    <section aria-label="Khách nói gì">
      <h2>Khách nói gì</h2>
      {resources.error && <p role="alert">{resources.error.message}</p>}
      {resources.data?.map((r) => (
        <EntityInsights key={r.id} id={r.id} name={r.name} targetType={kind.target} canEdit={canEdit} />
      ))}
    </section>
  );
}
