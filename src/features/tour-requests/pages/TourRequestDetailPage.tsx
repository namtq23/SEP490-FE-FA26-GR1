import { ItineraryDraftPanel, type DraftTarget } from '../components/ItineraryDraftPanel';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { AskDocumentsButton } from '@/features/ai-qa';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { isNotFound } from '@/lib/query';
import { USE_MOCK } from '@/lib/config';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { useTourRequest, useTourRequestAccess, useTourRequestMutation } from '../hooks/use-tour-requests';
import { TourRequestFormDialog } from '../components/TourRequestFormDialog';
import { TourRequestError } from '../components/TourRequestError';
import { TourRequestSuggestions } from '../components/TourRequestSuggestions';
import { RequestItineraryView } from '../components/RequestItineraryView';
import { itineraryOf } from '../utils/request-itinerary';
import { useSegments, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useTourMutation } from '@/features/tours/hooks/use-tours';
import s from '../components/TourRequestUi.module.css';

export function TourRequestDetailPage() {
  const { requestId } = useParams();
  const id = Number(requestId);
  const query = useTourRequest(Number.isInteger(id) && id > 0 ? id : undefined);
  const remove = useTourRequestMutation(id);
  const draft = useTourMutation();
  const [draftTarget, setDraftTarget] = useState<DraftTarget | null>(null);
  const navigate = useNavigate();
  const { canWrite } = useTourRequestAccess();
  const [editing, setEditing] = useState(false),
    [deleting, setDeleting] = useState(false);
  const segments = useSegments();
  const tiers = useStarTiers();
  useBreadcrumbLabel(query.data?.requestCode ?? null);
  if (USE_MOCK) return <p>Yêu cầu tour sử dụng tài khoản và dữ liệu API.</p>;
  if (!Number.isInteger(id) || id <= 0 || isNotFound(query.error))
    return <NotFoundPage message="Không tìm thấy yêu cầu tour." listTo="/tour-requests" />;
  if (query.error) return <TourRequestError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <p role="status">Đang tải yêu cầu tour…</p>;
  const r = query.data,
    used = r.tourCount > 0;
  const cell = (label: string, value: string | null) => (
    <div className={s.field}>
      <span className={s.subtle}>{label}</span>
      <p>{value || '—'}</p>
    </div>
  );
  return (
    <div className={s.page}>
      <PageHeader
        code={r.requestCode}
        title={r.partnerName}
        description={`Yêu cầu tour của đối tác ${r.partnerName} · ghi nhận ${formatDateTime(r.createdAt)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/tour-requests">← Danh sách</Link>
            </Button>
            <AskDocumentsButton
              size="default"
              scope={r.startDate ? { date: r.startDate } : {}}
              chips={r.startDate ? [{ key: 'date', label: `Ngày dùng ${formatDate(r.startDate)}` }] : []}
            />
            {canWrite && <Button onClick={() => setEditing(true)}>Sửa yêu cầu</Button>}
            {canWrite && (
              <Button
                disabled={draft.isPending}
                onClick={() =>
                  draft.mutate(
                    { kind: 'fromRequest', requestId: r.id },
                    {
                      onSuccess: (tour) => void navigate(`/tours/${tour.id}/days/1/edit`),
                    },
                  )
                }
              >
                {draft.isPending ? 'Đang chuẩn bị chương trình…' : 'Tạo chương trình từ yêu cầu →'}
              </Button>
            )}
          </>
        }
      />
      {draft.error && <TourRequestError error={draft.error} />}
      <section className={`${s.panel} ${s.grid}`} aria-label="Thông tin yêu cầu">
        {cell('Đối tác', r.partnerName)}
        {cell('Khởi hành dự kiến', r.startDate ? formatDate(r.startDate) : null)}
        {cell(
          'Số khách',
          `${formatNumber(r.guestCount)} khách (${formatNumber(r.adultCount ?? 0)} NL · ${formatNumber(r.childCount ?? 0)} TE)`,
        )}
        {cell('Ngày ghi nhận', formatDateTime(r.createdAt))}
        {cell(
          'Ngày về / số đêm',
          r.endDate ? `${formatDate(r.endDate)}${r.nights !== null ? ` · ${r.nights} đêm` : ''}` : null,
        )}
        {cell('Hướng dẫn viên', r.guideCount ? `${formatNumber(r.guideCount)} HDV` : null)}
        {cell('Tỉnh/thành', r.areas.map((a) => a.name).join(' – '))}
        {cell('Hạng khách sạn', tiers.data?.find((t) => Number(t.id) === r.starTierId)?.name ?? null)}
        {cell(
          'Thị trường khách',
          segments.data?.find((g) => Number(g.id) === r.marketSegmentId)?.name ?? null,
        )}
        {cell(
          'Ngân sách / khách',
          r.budgetPerPerson !== null
            ? `${formatNumber(r.budgetPerPerson, 2)} ${r.budgetCurrency ?? 'USD'}`
            : null,
        )}
      </section>
      <section className={s.panel} aria-label="Yêu cầu cụ thể">
        <h2>Yêu cầu cụ thể</h2>
        <p className={s.requirements}>{r.requirements || 'Đối tác chưa ghi yêu cầu riêng.'}</p>
      </section>
      {itineraryOf(r.extraction).length > 0 && (
        <section className={s.panel} aria-label="Lịch trình khách gửi">
          <h2>Lịch trình khách gửi</h2>
          <RequestItineraryView days={itineraryOf(r.extraction)} />
        </section>
      )}
      {r.sourceText && (
        <details className={s.panel}>
          <summary>Văn bản gốc đối tác gửi</summary>
          <p className={s.requirements}>{r.sourceText}</p>
        </details>
      )}
      <ItineraryDraftPanel
        requestId={r.id}
        hasItinerary={itineraryOf(r.extraction).length > 0}
        canWrite={canWrite}
        target={draftTarget}
      />
      <TourRequestSuggestions
        request={r}
        canWrite={canWrite}
        onDraft={(t) => setDraftTarget({ ...t, nonce: Date.now() })}
      />
      <section className={s.panel} aria-label="Tour đã lập">
        <h2>Chương trình đã lập từ yêu cầu</h2>
        <p>
          {used
            ? `${r.tourCount} chương trình đã lập. ${r.latestTourId ? 'Mở chương trình mới nhất để soạn dịch vụ và báo giá.' : ''}`
            : 'Chưa lập chương trình nào từ yêu cầu này.'}
        </p>
        {r.latestTourId && (
          <Button variant="outline" asChild>
            <Link to={`/tours/${r.latestTourId}`}>Xem chương trình mới nhất →</Link>
          </Button>
        )}
      </section>
      {canWrite && (
        <div className={s.actions}>
          <Button
            variant="outline"
            disabled={used}
            title={used ? 'Không xoá yêu cầu đã lập chương trình' : undefined}
            onClick={() => setDeleting(true)}
          >
            Xoá yêu cầu chưa lập chương trình
          </Button>
        </div>
      )}
      {editing && <TourRequestFormDialog request={r} close={() => setEditing(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={(open) => {
          if (!remove.isPending) setDeleting(open);
        }}
        title={`Xoá yêu cầu ${r.requestCode}?`}
        description="Chỉ xoá được yêu cầu chưa lập chương trình. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá yêu cầu"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(
            { kind: 'delete' },
            {
              onSuccess: () => {
                setDeleting(false);
                toast.success('Đã xoá yêu cầu tour');
                void navigate('/tour-requests');
              },
            },
          )
        }
      >
        <TourRequestError error={remove.error} />
      </ConfirmDialog>
    </div>
  );
}
