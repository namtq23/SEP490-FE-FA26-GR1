import { useQuery } from '@tanstack/react-query';
import { aspectLabel } from '@/features/tour-requests/utils/feedback-aspect';
import { httpClient } from '@/lib/http-client';
import { cn } from '@/lib/utils';
import { InsightAspectCard } from './InsightAspectCard';
import { groupByAspect, highlights, percent, type Insight } from './market-insights';
import { ProfileCard } from './ProfileCard';
import { ServiceTagList } from './ServiceTagList';

const resourceTypes: Record<string, { path: string; target: string }> = {
  hotel: { path: 'hotels', target: 'HOTEL' },
  restaurant: { path: 'restaurants', target: 'RESTAURANT' },
  attraction: { path: 'attractions', target: 'ATTRACTION' },
};

/** Tóm tắt đầu thẻ: thế mạnh và điểm cần lưu ý rõ nhất theo thị trường. */
function Highlights({ items }: { items: Insight[] }) {
  const columns = [
    { title: 'Thế mạnh', rows: highlights(items, 'good'), tone: 'text-success', box: 'bg-success-wash' },
    { title: 'Cần lưu ý', rows: highlights(items, 'bad'), tone: 'text-danger', box: 'bg-danger-wash' },
  ];
  return (
    <div className="mb-4 grid gap-3 md:grid-cols-2">
      {columns.map((c) => (
        <div key={c.title} className={cn('rounded-lg px-4 py-3', c.box)}>
          <p className={cn('mb-1.5 text-caption font-semibold uppercase', c.tone)}>{c.title}</p>
          {c.rows.length === 0 ? (
            <p className="text-table text-ink-3">Chưa có điểm rõ ràng.</p>
          ) : (
            <ul className="space-y-1">
              {c.rows.map((r) => (
                <li key={r.marketSegment.id + r.aspect} className="flex justify-between gap-3 text-table">
                  <span className="text-ink">
                    {r.marketSegment.name} · {aspectLabel(r.aspect)}
                  </span>
                  <span className={cn('font-medium tabular-nums', c.tone)}>
                    {percent(r.score)} · {r.groupCount} đoàn
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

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
  const items = insights.data?.items ?? [];
  const groups = groupByAspect(items);
  const markets = new Set(items.map((r) => r.marketSegment.id)).size;
  return (
    <ProfileCard
      id={'insights-' + id}
      title={name}
      aside={
        items.length > 0 && (
          <span className="text-caption text-ink-3">
            {markets} thị trường · {groups.length} khía cạnh
          </span>
        )
      }
    >
      {insights.isPending && <p className="text-table text-ink-3">Đang tải phản hồi theo thị trường…</p>}
      {insights.error && (
        <p role="alert" className="text-table text-danger">
          {insights.error.message}
        </p>
      )}
      {insights.data && items.length === 0 && (
        <p className="text-table text-ink-3">Chưa đủ phản hồi để tổng hợp.</p>
      )}
      {items.length > 0 && (
        <>
          <Highlights items={items} />
          <div className="grid gap-3 lg:grid-cols-2">
            {groups.map((g) => (
              <InsightAspectCard key={g.aspect} group={g} />
            ))}
          </div>
        </>
      )}
      <ServiceTagList id={id} targetType={targetType} canEdit={canEdit} />
    </ProfileCard>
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
  if (!kind) return <p className="text-table text-ink-3">Chưa có tổng hợp cho loại nhà cung cấp này.</p>;
  return (
    <section aria-label="Khách nói gì" className="space-y-4">
      <p className="text-table text-ink-3">
        Tổng hợp từ phản hồi đoàn theo từng thị trường. Điểm từ −100% (chê) đến +100% (khen); khía cạnh có
        điểm thấp nhất hiện trước.
      </p>
      {resources.error && (
        <p role="alert" className="text-table text-danger">
          {resources.error.message}
        </p>
      )}
      {resources.data?.map((r) => (
        <EntityInsights key={r.id} id={r.id} name={r.name} targetType={kind.target} canEdit={canEdit} />
      ))}
    </section>
  );
}
