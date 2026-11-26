import { Banner } from '@/components/common/Banner';
import { formatDateTime } from '@/lib/format';
import { useQuotationApprovalHistory } from '../../hooks/use-quotation-approval';
import { APPROVAL_ACTION_LABELS, type QuotationApprovalEvent } from '../../services/quotation-approval.api';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { approvalBannerConfig, type ApprovalRights } from '../../utils/approval-banner';

function ApprovalHistory({ events }: { events: QuotationApprovalEvent[] }) {
  if (events.length === 0) return null;
  return (
    <details className="text-caption">
      <summary className="cursor-pointer">Lịch sử duyệt ({events.length})</summary>
      <ol className="mt-1 flex flex-col gap-1">
        {events.map((e) => (
          <li key={e.id}>
            {formatDateTime(e.at)} · {APPROVAL_ACTION_LABELS[e.action]}
            {e.actorName && <> · {e.actorName}</>}
            {e.comment && <> — {e.comment}</>}
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Banner duyệt + lịch sử duyệt cho báo giá chưa gửi khách. */
export function ApiApprovalBanner({
  detail,
  rights,
}: {
  detail: BackendQuotationDetail;
  rights: ApprovalRights;
}) {
  const unsent = !detail.sentAt && ['DRAFT', 'READY'].includes(detail.status);
  const status = detail.approvalStatus ?? 'NONE';
  const history = useQuotationApprovalHistory(String(detail.id), unsent);
  if (!unsent) return null;
  const events = history.data ?? [];
  const submitted = events.find((e) => e.action === 'SUBMIT');
  const config = approvalBannerConfig(
    status,
    rights,
    events.find((e) => e.action === 'REJECT'),
    {
      name: detail.createdByName,
      submittedAt: submitted ? formatDateTime(submitted.at) : null,
    },
  );
  if (!config) return null;
  return (
    <div className="flex flex-col gap-1">
      <Banner variant={config.variant} title={config.title} detail={config.detail} />
      <ApprovalHistory events={events} />
    </div>
  );
}
