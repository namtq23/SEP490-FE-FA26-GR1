import { Download, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isNotFound } from '@/lib/query';
import { downloadBlob } from '@/lib/xlsx';
import { CostEstimateSheet } from '../components/estimate/CostEstimateSheet';
import '../components/estimate/cost-estimate-print.css';
import { useCostEstimate, useCostEstimates, useGenerateCostEstimate } from '../hooks/use-cost-estimate';
import { useQuotation } from '../hooks/use-quotes';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { buildCostEstimateCsv } from '../utils/cost-estimate';

/** UC-Q06 — Dự toán của báo giá đã xác nhận: lập (một lần), xem chi phí theo NCC, in, xuất CSV cho Excel. */
export function QuoteEstimatePage() {
  const { quoteId = '' } = useParams();
  const { can, user } = usePermissions();
  const { data: quote, error, isLoading } = useQuotation(quoteId);
  if (isNotFound(error)) return <NotFoundPage message="Không tìm thấy báo giá." listTo="/quotes" />;
  if (error) return <Banner variant="danger" title="Chưa tải được báo giá" detail={error.message} />;
  if (isLoading || !quote) return <Skeleton className="h-96 w-full" />;
  if (!can('quotes.view_all') && quote.ownerId !== user?.id) return <ForbiddenPage />;
  if (!quote.apiDetail)
    return (
      <Banner variant="info" title="Dự toán chỉ có ở báo giá thật" detail="Báo giá mẫu không lập dự toán." />
    );
  return (
    <EstimateView
      quoteId={quoteId}
      detail={quote.apiDetail}
      canManage={can('quotes.edit', { ownerId: quote.ownerId })}
    />
  );
}

function EstimateView({
  quoteId,
  detail,
  canManage,
}: {
  quoteId: string;
  detail: BackendQuotationDetail;
  canManage: boolean;
}) {
  const list = useCostEstimates(quoteId);
  const latest = list.data?.at(-1);
  const estimate = useCostEstimate(quoteId, latest?.id);
  const generate = useGenerateCostEstimate(quoteId);
  const [confirming, setConfirming] = useState(false);
  const confirmed = detail.status === 'CONFIRMED';
  const selected = detail.options.find((o) => o.isSelected);

  useEffect(() => {
    document.body.classList.add('printing-cost-estimate');
    return () => document.body.classList.remove('printing-cost-estimate');
  }, []);

  const exportCsv = () => {
    if (!estimate.data) return;
    downloadBlob(
      new Blob([buildCostEstimateCsv(estimate.data)], { type: 'text/csv;charset=utf-8' }),
      `du-toan-${estimate.data.estimateNumber}.csv`,
    );
  };

  return (
    <div id="cost-estimate-print" className="flex flex-col gap-section-gap">
      <PageHeader
        title="Dự toán"
        code={`${detail.quotationNumber} · v${detail.versionNumber}${estimate.data ? ` · ${estimate.data.estimateNumber}` : ''}`}
        description={`${detail.tourName ?? ''} · ${detail.partnerName ?? ''}`}
        actions={
          <div data-print-hidden className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/quotes/${quoteId}`}>← Báo giá</Link>
            </Button>
            {estimate.data && (
              <>
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer aria-hidden /> In
                </Button>
                <Button size="sm" onClick={exportCsv}>
                  <Download aria-hidden /> Xuất Excel (CSV)
                </Button>
              </>
            )}
          </div>
        }
      />

      {list.isPending || (latest && estimate.isPending) ? (
        <Skeleton className="h-64 w-full" />
      ) : list.error || estimate.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được dự toán"
          detail={(list.error ?? estimate.error)?.message}
        />
      ) : estimate.data ? (
        <CostEstimateSheet estimate={estimate.data} />
      ) : !confirmed ? (
        <Banner
          variant="info"
          title="Chưa lập được dự toán"
          detail="Dự toán được lập sau khi khách xác nhận báo giá (trạng thái Đã xác nhận)."
        />
      ) : !canManage ? (
        <Banner variant="info" title="Chưa có dự toán" detail="Người lập báo giá chưa lập dự toán." />
      ) : (
        <section className="flex flex-col items-start gap-3 rounded-md border border-dashed border-rule-strong p-6">
          <h2 className="font-serif text-section text-ink">Chưa có dự toán</h2>
          <p className="max-w-prose text-body text-ink-2">
            Dự toán lấy giá vốn của {selected ? `phương án ${selected.code}` : 'báo giá'} cho{' '}
            {detail.payingGuestCount} khách + {detail.focGuestCount} FOC, chia theo nhà cung cấp, làm căn cứ
            đặt dịch vụ và thanh toán nhà cung cấp.
          </p>
          <Button onClick={() => setConfirming(true)}>Lập dự toán</Button>
        </section>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => !generate.isPending && setConfirming(open)}
        title="Lập dự toán từ báo giá này?"
        description="Dự toán là bản chốt: không sửa, không xoá và không lập lại. Chi phí lấy đúng theo báo giá đã xác nhận."
        confirmLabel="Lập dự toán"
        pending={generate.isPending}
        onConfirm={() =>
          generate.mutate(undefined, {
            onSuccess: (s) => {
              setConfirming(false);
              toast.success(`Đã lập dự toán ${s.estimateNumber}`);
            },
          })
        }
      >
        {generate.error && (
          <p role="alert" className="text-caption text-danger">
            {generate.error.message}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
