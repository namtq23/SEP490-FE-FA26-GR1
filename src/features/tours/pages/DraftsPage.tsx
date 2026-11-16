import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { formatDate, formatDateTime } from '@/lib/format';
import type { BackendQuotationHeader } from '@/features/quotes/services/quotation-list.api';
import { useTours } from '../hooks/use-tours';
import { quoteDraftKeys, useQuoteDrafts } from '../hooks/use-quote-draft';
import { tourQuotationService } from '../services/tour-quotation.api';
import { TourError, TourHeading, TourPage } from '../components/TourUi';
import s from './DraftsPage.module.css';

type Tab = 'forms' | 'tours' | 'quotes';

/**
 * Việc đang làm dở của seller: form báo giá chưa bấm Tạo (nháp trên server), tour mẫu đang Nháp và
 * báo giá đã tạo nhưng chưa gửi. Mỗi dòng có nút Tiếp tục để quay lại đúng chỗ.
 */
export function DraftsPage() {
  const [params, setParams] = useSearchParams();
  const tab = (['forms', 'tours', 'quotes'] as const).find((t) => t === params.get('tab')) ?? 'forms';
  const forms = useQuoteDrafts();
  const tours = useTours({ page: 1, pageSize: 50, status: 'DRAFT', createdBy: 'me' });
  const { user } = usePermissions();
  const quotes = useQuery({
    queryKey: ['quotes', user?.id, 'drafts-of-me'],
    queryFn: () =>
      httpClient.get<{ data: BackendQuotationHeader[] }>('/quotations', {
        createdBy: 'me',
        status: 'DRAFT',
        page: 1,
        pageSize: 50,
      }),
    enabled: !!user,
  });
  const counts: Record<Tab, number | undefined> = {
    forms: forms.data?.length,
    tours: tours.data?.meta.total,
    quotes: quotes.data?.data.length,
  };
  const labels: Record<Tab, string> = {
    forms: 'Form báo giá chưa tạo',
    tours: 'Tour nháp',
    quotes: 'Báo giá chưa gửi',
  };
  return (
    <TourPage>
      <TourHeading
        title="Bản nháp"
        description="Việc bạn đang làm dở — nháp tự lưu trên hệ thống, không mất khi đăng xuất hay đổi máy."
      />
      <div className={s.tabs} role="tablist" aria-label="Loại bản nháp">
        {(Object.keys(labels) as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setParams({ tab: t }, { replace: true })}
          >
            {labels[t]}
            {counts[t] !== undefined && <span className={s.count}>{counts[t]}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" className={s.panel}>
        {tab === 'forms' && <FormDrafts query={forms} />}
        {tab === 'tours' && (
          <List
            error={tours.error}
            loading={tours.isPending}
            empty="Không có tour nháp. Tour mới tạo và bản nhân bản ở trạng thái Nháp cho đến khi bạn Hoàn tất."
            rows={(tours.data?.data ?? []).map((t) => ({
              key: t.id,
              title: `${t.code} · ${t.name}`,
              meta: `${t.durationDays} ngày · ${t.plannedDayCount}/${t.durationDays} ngày đã soạn`,
              to: `/tours/${t.id}`,
              action: 'Tiếp tục soạn',
            }))}
          />
        )}
        {tab === 'quotes' && (
          <List
            error={quotes.error}
            loading={quotes.isPending}
            empty="Không có báo giá nháp."
            rows={(quotes.data?.data ?? []).map((q) => ({
              key: q.id,
              title: `${q.quotationNumber} · ${q.tourName}`,
              meta: `${q.partnerName} · khởi hành ${formatDate(q.startDate)} · ${q.payingGuestCount}+${q.focGuestCount} khách`,
              to: `/quotes/${q.id}`,
              action: 'Mở báo giá',
            }))}
          />
        )}
      </div>
    </TourPage>
  );
}

function FormDrafts({ query }: { query: ReturnType<typeof useQuoteDrafts> }) {
  const cache = useQueryClient();
  const { user } = usePermissions();
  const [removing, setRemoving] = useState<number | null>(null);
  return (
    <List
      error={query.error}
      loading={query.isPending}
      empty="Không có form báo giá dở. Form “Tạo báo giá cho đoàn” tự lưu nháp khi bạn nhập."
      rows={(query.data ?? []).map((d) => ({
        key: d.tourId,
        title: `${d.tourCode} · ${d.tourName}`,
        meta: `Lưu lúc ${formatDateTime(d.updatedAt)}${d.payload.startDate ? ` · khởi hành ${formatDate(d.payload.startDate)}` : ''} · ${d.payload.paying ?? 0}+${d.payload.foc ?? 0} khách`,
        to: `/tours/${d.tourId}/quotation/new`,
        action: 'Tiếp tục',
        extra: (
          <Button
            variant="link"
            className="text-danger"
            disabled={removing === d.tourId}
            onClick={() => {
              if (!window.confirm('Xoá nháp form báo giá này? Không khôi phục được.')) return;
              setRemoving(d.tourId);
              void tourQuotationService
                .removeDraft(String(d.tourId))
                .then(() => {
                  toast.success('Đã xoá nháp.');
                  void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id) });
                })
                .finally(() => setRemoving(null));
            }}
          >
            Xoá nháp
          </Button>
        ),
      }))}
    />
  );
}

function List({
  rows,
  loading,
  error,
  empty,
}: {
  rows: { key: number; title: string; meta: string; to: string; action: string; extra?: React.ReactNode }[];
  loading: boolean;
  error: Error | null;
  empty: string;
}) {
  if (loading) return <p role="status">Đang tải…</p>;
  if (error) return <TourError error={error} />;
  if (!rows.length) return <p className={s.empty}>{empty}</p>;
  return (
    <ul className={s.list}>
      {rows.map((r) => (
        <li key={r.key}>
          <div className={s.text}>
            <Link to={r.to} className={s.title}>
              {r.title}
            </Link>
            <span className={s.meta}>{r.meta}</span>
          </div>
          <div className={s.actions}>
            {r.extra}
            <Button asChild>
              <Link to={r.to}>{r.action}</Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
