import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCountryOptions } from '@/features/settings/hooks/use-visa-exemptions';
import { formatDate } from '@/lib/format';
import { ApplyVisaServiceBar } from '../components/guests/ApplyVisaServiceBar';
import { GuestFormSheet } from '../components/guests/GuestFormSheet';
import { GuestImportPanel } from '../components/guests/GuestImportPanel';
import { GuestRosterTable } from '../components/guests/GuestRosterTable';
import { useGuestVisaTypes, useQuotationGuests, useRemoveGuest } from '../hooks/use-quotation-guests';
import { SPECIAL_REQUEST_LABEL, type Guest, type SpecialRequest } from '../services/quotation-guests.api';

const STAGE_LABEL: Record<string, string> = {
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Chuẩn bị đoàn',
  RUNNING: 'Đang chạy',
  AWAITING_FEEDBACK: 'Chờ feedback',
  DONE: 'Hoàn tất',
};

/**
 * UC-D02 thông tin đoàn + UC-D03 cập nhật visa theo đoàn, gắn với báo giá đã xác nhận.
 * Sale phụ trách: nhập/sửa khách, loại visa khách chọn, yêu cầu đặc biệt. Nhân viên visa (Xe–Visa): chọn dịch vụ
 * visa của NCC. Mở từ báo giá (/quotes/:id/group) hoặc từ hàng việc visa (/visa-work/:id).
 */
export function QuoteGroupPage() {
  const { quoteId = '' } = useParams();
  const fromVisaWork = useLocation().pathname.startsWith('/visa-work');
  const list = useQuotationGuests(quoteId);
  const visaTypes = useGuestVisaTypes();
  const countriesQuery = useCountryOptions();
  const remove = useRemoveGuest(quoteId);
  const [sheet, setSheet] = useState<{ open: boolean; guest?: Guest }>({ open: false });
  const [removing, setRemoving] = useState<Guest | null>(null);
  const countries = useMemo(
    () => (countriesQuery.data ?? []).map((c) => ({ id: Number(c.id), name: c.name })),
    [countriesQuery.data],
  );

  if (list.error) return <Banner variant="danger" title="Chưa tải được đoàn khách" detail={list.error.message} />;
  if (!list.data) return <Skeleton className="h-96 w-full" />;
  const { quotation: q, guests, summary, canEditRoster, canEditVisa } = list.data;
  const done = q.fulfilmentStage === 'DONE';
  const backTo = fromVisaWork ? '/visa-work' : `/quotes/${quoteId}`;

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Đoàn khách"
        code={`${q.quotationNumber} · v${q.versionNumber}${q.fulfilmentStage ? ` · ${STAGE_LABEL[q.fulfilmentStage] ?? q.fulfilmentStage}` : ''}`}
        description={`${q.tourName ?? ''} · ${q.partnerName ?? ''} · ${formatDate(q.startDate)} → ${formatDate(q.endDate)}`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={backTo}>{fromVisaWork ? '← Hàng việc visa' : '← Báo giá'}</Link>
            </Button>
            {canEditRoster && (
              <Button size="sm" onClick={() => setSheet({ open: true })}>
                <Plus aria-hidden /> Thêm khách
              </Button>
            )}
          </div>
        }
      />

      {q.status !== 'CONFIRMED' || !q.fulfilmentStage ? (
        <Banner variant="info" title="Đoàn khách nhập sau khi khách xác nhận báo giá" />
      ) : done ? (
        <Banner variant="info" title="Báo giá đã hoàn tất" detail="Danh sách đoàn và visa chỉ còn xem." />
      ) : null}

      <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-md border border-rule bg-sheet px-4 py-3 text-body">
        <div>
          <dt className="inline text-ink-3">Khách: </dt>
          <dd className={`inline font-semibold ${summary.count === summary.expected ? 'text-success' : 'text-gold-ink'}`}>
            {summary.count}/{summary.expected}
          </dd>
        </div>
        {(Object.entries(summary.specialRequests) as [SpecialRequest, number][]).map(([k, n]) => (
          <div key={k}>
            <dt className="inline text-ink-3">{SPECIAL_REQUEST_LABEL[k]}: </dt>
            <dd className="inline font-semibold">{n}</dd>
          </div>
        ))}
        <div>
          <dt className="inline text-ink-3">Làm visa: </dt>
          <dd className="inline font-semibold">
            {summary.visaGuests}
            {summary.visaPending > 0 && <span className="text-gold-ink"> · {summary.visaPending} chờ nhân viên visa</span>}
          </dd>
        </div>
      </dl>

      {canEditRoster && visaTypes.data && (
        <GuestImportPanel quoteId={quoteId} countries={countries} visaTypes={visaTypes.data} />
      )}
      {canEditVisa && <ApplyVisaServiceBar quoteId={quoteId} summary={summary} />}

      <GuestRosterTable
        quoteId={quoteId}
        guests={guests}
        canEditRoster={canEditRoster}
        canEditVisa={canEditVisa}
        onEdit={(guest) => setSheet({ open: true, guest })}
        onRemove={setRemoving}
      />

      {canEditRoster && (
        <GuestFormSheet
          open={sheet.open}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
          quoteId={quoteId}
          guest={sheet.guest}
          countries={countries}
          visaTypes={visaTypes.data ?? []}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Xoá khách ${removing?.fullName ?? ''}?`}
        description="Khách bị xoá khỏi danh sách đoàn, kể cả dịch vụ visa đã chọn."
        confirmLabel="Xoá khách"
        destructive
        pending={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
      />
    </div>
  );
}
