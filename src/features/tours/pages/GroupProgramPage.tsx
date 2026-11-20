import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { useQuotation } from '@/features/quotes/hooks/use-quotes';
import { useApiWorkspaceControls } from '@/features/quotes/components/api-view/ApiWorkspaceControls';
import { TourError, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { ProgramTable } from '../components/ProgramTable';
import type { BackendQuotationDetail } from '@/features/quotes/services/quotation-detail.api';
import { formatDate } from '@/lib/format';
import { QuotationVersions } from '@/features/quotes/components/api-view/QuotationVersions';

export function GroupProgramPage() {
  const { quoteId = '' } = useParams();
  const query = useQuotation(quoteId);
  const { can, user } = usePermissions();
  if (query.isPending)
    return (
      <TourPage>
        <p>Đang tải chương trình đoàn…</p>
      </TourPage>
    );
  if (query.error)
    return (
      <TourPage>
        <TourError error={query.error} retry={() => void query.refetch()} />
      </TourPage>
    );
  if (!query.data?.apiDetail)
    return (
      <TourPage>
        <p>Chương trình này chưa có dữ liệu API.</p>
      </TourPage>
    );
  if (!can('quotes.view_all') && query.data.ownerId !== user?.id) return <ForbiddenPage />;
  return (
    <Program detail={query.data.apiDetail} editable={can('quotes.edit', { ownerId: query.data.ownerId })} />
  );
}
function Program({ detail: d, editable }: { detail: BackendQuotationDetail; editable: boolean }) {
  const controls = useApiWorkspaceControls(String(d.id), d);
  const canEdit = editable && !d.sentAt && ['DRAFT', 'READY'].includes(d.status);
  return (
    <TourPage>
      <TourHeading
        title={`Chương trình tour · ${d.tourName}`}
        description={`${d.quotationNumber} · Phiên bản ${d.versionNumber}`}
        actions={
          <>
            {canEdit && (
              <Button variant="outline" onClick={() => controls.open({ kind: 'header' })}>
                Thông tin đoàn
              </Button>
            )}
            <Button asChild>
              <Link to={`/quotes/${d.id}`}>Chi tiết báo giá</Link>
            </Button>
            {!!d.sourceTourId && (
              <Button asChild variant="outline">
                <Link to={`/tours/${d.sourceTourId}`}>← Tour gốc</Link>
              </Button>
            )}
          </>
        }
      />
      <QuotationVersions
        id={d.id}
        program
        createVersion={editable ? () => controls.open({ kind: 'versions' }) : undefined}
        applyVersion={editable ? () => controls.open({ kind: 'apply' }) : undefined}
        pending={controls.pending}
      />
      <TourPanel>
        <p>
          BBK Travel → {d.partnerName} | {formatDate(d.startDate)} – {formatDate(d.endDate)} |{' '}
          {d.payingGuestCount} khách trả tiền + {d.focGuestCount} FOC
        </p>
        {d.terms
          .filter((t) => t.termType === 'GENERAL' && t.languageCode === 'vi')
          .map((t, i) => (
            <p key={i}>{t.content}</p>
          ))}
        <TourNotice>
          Thay đổi chỉ áp dụng cho đoàn này. Giá đã lưu không tự cập nhật khi đổi lịch; kiểm tra lại giá theo
          ngày sử dụng trước khi gửi.
        </TourNotice>
      </TourPanel>
      {!!d.unpricedItemIds?.length && (
        <TourNotice>
          {d.unpricedItemIds.length} dịch vụ đang chờ giá, chưa được cộng vào tổng báo giá.
        </TourNotice>
      )}
      <TourError error={controls.error} />
      {canEdit && !!d.invalidPriceItemIds?.length && (
        <TourNotice>
          {d.invalidPriceItemIds.length} dòng giá không phù hợp ngày dùng, phân khúc, đơn vị hoặc dịch vụ; cần
          chọn lại trước khi gửi.
        </TourNotice>
      )}
      <h2>Chương trình tour & tiêu chuẩn dịch vụ</h2>
      <ProgramTable
        detail={d}
        editDay={
          canEdit
            ? (day) =>
                controls.open({
                  kind: 'day',
                  dayNumber: day.dayNumber,
                  title: day.title ?? '',
                  description: day.description,
                })
            : undefined
        }
        editItem={canEdit ? (item) => controls.open({ kind: 'item', item }) : undefined}
      />
      <TourNotice>
        Bữa ăn được hiển thị theo dịch vụ đã nhập; chưa phân tách sáng/trưa/tối tự động.
      </TourNotice>
      {controls.dialog}
    </TourPage>
  );
}
