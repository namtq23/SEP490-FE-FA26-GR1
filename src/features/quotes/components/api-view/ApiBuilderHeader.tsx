import { toast } from 'sonner';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { SaveIndicator } from '@/components/common/SaveIndicator';
import { StatusStamp } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import { formatQuoteCode } from '../../utils/revision';
import { ApiStatusBanner } from './ApiStatusBanner';
import type { useApiWorkspaceControls } from './ApiWorkspaceControls';
import { WorkspaceButtons } from './WorkspaceButtons';

export function ApiBuilderHeader({
  quote,
  detail,
  controls,
  editable,
  canManage,
}: {
  quote: Quotation;
  detail: BackendQuotationDetail;
  controls: ReturnType<typeof useApiWorkspaceControls>;
  editable: boolean;
  canManage: boolean;
}) {
  return (
    <PageHeader
      className="quotation-page-header"
      code={formatQuoteCode(quote.code, quote.revision)}
      title={quote.tourName}
      status={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${detail.id}/program`}>← Chương trình đoàn</Link>
          </Button>
          <StatusStamp entity="quotation" status={quote.status} />
          {editable && (
            <SaveIndicator
              state={controls.saveState}
              savedAt={controls.savedAt}
              onRetry={() => controls.lastCommand && controls.run(controls.lastCommand)}
              className="ml-2"
            />
          )}
        </>
      }
      actions={
        <>
          {editable && (
            <Button
              variant="outline"
              size="sm"
              disabled={controls.pending}
              onClick={() =>
                controls.error && controls.lastCommand
                  ? controls.run(controls.lastCommand)
                  : toast.success('Các thay đổi đã được lưu')
              }
            >
              Lưu nháp
            </Button>
          )}
          <WorkspaceButtons
            editable={editable}
            canManage={canManage}
            detail={detail}
            controls={controls}
            hideHeaderEdit
          />
        </>
      }
    >
      <ApiStatusBanner quote={quote} detail={detail} />
      {controls.error && (
        <Banner variant="danger" title="Chưa lưu được thay đổi" detail={controls.error.message} />
      )}
      {!!detail.invalidPriceItemIds?.length && (
        <Banner
          variant="warning"
          title="Cần chọn lại giá theo ngày sử dụng"
          detail={`${detail.invalidPriceItemIds.length} dòng có giá không còn hiệu lực. Mở Sửa dịch vụ để chọn giá Kho giá mới hoặc nhập giá đã xác nhận.`}
        />
      )}
      {!editable && (
        <Banner
          variant="info"
          title="Chế độ xem báo giá"
          detail={
            detail.sentAt
              ? 'Phiên bản đã gửi được giữ nguyên. Tạo bản sửa mới để tiếp tục chỉnh sửa.'
              : 'Bạn có quyền xem báo giá này.'
          }
        />
      )}
    </PageHeader>
  );
}
