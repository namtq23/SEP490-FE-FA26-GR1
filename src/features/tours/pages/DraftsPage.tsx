import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { formatDate, formatDateTime } from '@/lib/format';
import type { BackendQuotationHeader } from '@/features/quotes/services/quotation-list.api';
import { useTours } from '../hooks/use-tours';
import { quoteDraftKeys, useQuoteDrafts } from '../hooks/use-quote-draft';
import { tourQuotationService } from '../services/tour-quotation.api';
import { toursService } from '../services/tours.api';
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
        {tab === 'forms' && (
          <List
            error={forms.error}
            loading={forms.isPending}
            empty="Không có form báo giá dở. Form “Tạo báo giá cho đoàn” tự lưu nháp khi bạn nhập."
            rows={(forms.data ?? []).map((d) => ({
              key: d.tourId,
              title: `${d.tourCode} · ${d.tourName}`,
              meta: `Lưu lúc ${formatDateTime(d.updatedAt)}${d.payload.startDate ? ` · khởi hành ${formatDate(d.payload.startDate)}` : ''} · ${d.payload.paying ?? 0}+${d.payload.foc ?? 0} khách`,
              to: `/tours/${d.tourId}/quotation/new`,
              action: 'Tiếp tục',
              extra: (
                <DeleteDraft
                  what={`nháp form báo giá của ${d.tourCode}`}
                  detail="Chỉ xoá phần đã nhập trong form; tour mẫu vẫn giữ nguyên."
                  run={() => tourQuotationService.removeDraft(String(d.tourId))}
                  refresh={quoteDraftKeys.all(user?.id)}
                />
              ),
            }))}
          />
        )}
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
              extra: (
                <DeleteDraft
                  what={`tour nháp ${t.code} “${t.name}”`}
                  detail="Xoá cả các ngày và dịch vụ của tour. Tour đã dùng tạo báo giá thì không xoá được."
                  run={() => toursService.remove(String(t.id))}
                  refresh={['tours']}
                />
              ),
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
              extra: (
                <DeleteDraft
                  what={`báo giá nháp ${q.quotationNumber}`}
                  detail="Báo giá chưa gửi khách nên xoá được; báo giá đã gửi thì dùng Huỷ trong màn báo giá."
                  run={() => httpClient.delete<void>(`/quotations/${q.id}`)}
                  refresh={['quotes']}
                />
              ),
            }))}
          />
        )}
      </div>
    </TourPage>
  );
}

/** Nút xoá dùng chung cho mọi loại nháp: hỏi lại bằng hộp xác nhận, lỗi (vd 409) hiện ngay trong hộp. */
function DeleteDraft({
  what,
  detail,
  run,
  refresh,
}: {
  what: string;
  detail: string;
  run: () => Promise<unknown>;
  refresh: QueryKey;
}) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const remove = useMutation({
    mutationFn: run,
    onSuccess: () => {
      setOpen(false);
      toast.success(`Đã xoá ${what}.`);
      void cache.invalidateQueries({ queryKey: refresh });
    },
  });
  return (
    <>
      <Button
        variant="ghost"
        className="text-danger"
        aria-label={`Xoá ${what}`}
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden />
        Xoá
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => !remove.isPending && setOpen(o)}
        title={`Xoá ${what}?`}
        description={`${detail} Xoá xong không khôi phục được.`}
        confirmLabel={remove.isPending ? 'Đang xoá…' : 'Xoá'}
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.error && (
          <p role="alert" className="text-body text-danger">
            {remove.error.message}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}

function List({
  rows,
  loading,
  error,
  empty,
}: {
  rows: { key: number; title: string; meta: string; to: string; action: string; extra?: ReactNode }[];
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
