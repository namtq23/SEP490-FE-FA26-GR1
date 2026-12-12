import { Route } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { SaveIndicator } from '@/components/common/SaveIndicator';
import { StatusStamp } from '@/components/common/StatusBadge';
import { ApprovalBadge } from '../QuoteList/ApprovalBadge';
import { Button } from '@/components/ui/button';
import { AskDocumentsButton } from '@/features/ai-qa';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import { QuotationVersions } from './QuotationVersions';
import { ApiStatusBanner } from './ApiStatusBanner';
import { ApiApprovalBanner } from './ApiApprovalBanner';
import type { ApprovalRights } from '../../utils/approval-banner';
import type { useApiWorkspaceControls } from './ApiWorkspaceControls';
import { WorkspaceButtons } from './WorkspaceButtons';
import { GroupStatusLink } from '../header/GroupStatusLink';
import { quoteListHref } from '../../utils/list-return';
import { QuotationShareButton } from './QuotationShareDialog';

export function ApiBuilderHeader({
  quote,
  detail,
  controls,
  editable,
  canManage,
  rights,
  canShare = false,
  isCollaborator = false,
}: {
  quote: Quotation;
  detail: BackendQuotationDetail;
  controls: ReturnType<typeof useApiWorkspaceControls>;
  editable: boolean;
  canManage: boolean;
  rights: ApprovalRights;
  /** Người tạo: cấp/thu hồi quyền cùng sửa. */
  canShare?: boolean;
  /** Người xem được người tạo cấp quyền cùng sửa. */
  isCollaborator?: boolean;
}) {
  return (
    <PageHeader
      className="quotation-page-header"
      back={{ to: quoteListHref(), label: 'Danh sách báo giá' }}
      code={`${quote.code} · v${detail.versionNumber}`}
      title={quote.tourName}
      status={
        <>
          <StatusStamp entity="quotation" status={quote.status} />
          <ApprovalBadge
            quote={{ status: quote.status, approvalStatus: detail.approvalStatus ?? 'NONE' }}
            className="inline-flex"
          />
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
          <AskDocumentsButton
            scope={{ quotationId: Number(detail.id) }}
            chips={[{ key: 'quotationId', label: `Báo giá ${quote.code}` }]}
          />
          {/* Trang con của báo giá: nút rõ ràng, không mũi tên "←" để khỏi nhầm với quay lại (#113). */}
          <Button
            variant="outline"
            size="sm"
            className="border-primary/50 bg-primary/10 font-medium text-primary-ink hover:bg-primary/15"
            asChild
          >
            <Link to={`/quotes/${detail.id}/program`}>
              <Route aria-hidden />
              Chương trình đoàn
            </Link>
          </Button>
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
          {canShare && <QuotationShareButton quotationId={String(detail.id)} />}
          <WorkspaceButtons
            quote={quote}
            editable={editable}
            canManage={canManage}
            detail={detail}
            controls={controls}
            rights={rights}
            hideHeaderEdit
          />
        </>
      }
    >
      <QuotationVersions
        id={detail.id}
        createVersion={canManage ? () => controls.open({ kind: 'versions' }) : undefined}
        applyVersion={canManage ? () => controls.open({ kind: 'apply' }) : undefined}
        pending={controls.pending}
      />
      {quote.status === 'confirmed' && <GroupStatusLink quote={quote} />}
      <ApiStatusBanner quote={quote} detail={detail} />
      <ApiApprovalBanner detail={detail} rights={rights} />
      {controls.error && (
        <Banner variant="danger" title="Chưa lưu được thay đổi" detail={controls.error.message} />
      )}
      {editable && !!detail.invalidPriceItemIds?.length && (
        <Banner
          variant="warning"
          title="Cần kiểm tra lại giá dịch vụ"
          detail={`${detail.invalidPriceItemIds.length} dòng có giá không phù hợp ngày dùng, phân khúc, đơn vị hoặc dịch vụ. Mở Sửa dịch vụ để chọn lại NCC và giá.`}
        />
      )}
      {isCollaborator && (
        <Banner
          variant="info"
          title="Báo giá được chia sẻ cho bạn"
          detail="Người tạo đã cấp quyền cùng sửa. Bạn thao tác được như người tạo, trừ xoá nháp và chia sẻ quyền."
        />
      )}
      {!editable && !(detail.approvalStatus === 'PENDING' && !detail.sentAt) && (
        <Banner
          variant="info"
          title="Chế độ xem báo giá"
          detail={
            !canManage
              ? 'Bạn chỉ có quyền xem. Chỉ người tạo hoặc người được cấp quyền mới thao tác được báo giá này.'
              : detail.sentAt
                ? 'Phiên bản đã gửi được giữ nguyên. Tạo phiên bản mới để tiếp tục chỉnh sửa.'
                : 'Bạn có quyền xem báo giá này.'
          }
        />
      )}
    </PageHeader>
  );
}
