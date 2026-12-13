import type { BannerVariant } from '@/components/common/Banner';
import type { QuotationApprovalEvent } from '../services/quotation-approval.api';

export interface ApprovalRights {
  canSendDirect: boolean;
  canApprove: boolean;
  /** Người đang xem là người tạo báo giá. */
  isOwner: boolean;
}

interface Config {
  variant: BannerVariant;
  title: string;
  detail?: string;
}

/**
 * Chế độ gửi của Sale và trạng thái duyệt — chỉ cho bản chưa gửi khách.
 * `latestReject` = lý do trả về gần nhất (hiện khi đang bị trả về).
 */
export function approvalBannerConfig(
  status: string,
  rights: ApprovalRights,
  latestReject?: QuotationApprovalEvent,
  /** Người tạo báo giá + lúc gửi duyệt gần nhất — Trưởng BP Thị trường biết mình đang duyệt báo giá của ai. */
  creator?: { name?: string | null; submittedAt?: string | null },
): Config | null {
  if (!rights.isOwner) {
    if (status === 'PENDING' && rights.canApprove) {
      const who = creator?.name?.trim();
      const by = who
        ? `Do ${who} tạo${creator?.submittedAt ? ` · gửi duyệt ${creator.submittedAt}` : ''}. `
        : '';
      return {
        variant: 'warning',
        title: who ? `Báo giá của ${who} đang chờ bạn duyệt` : 'Báo giá đang chờ bạn duyệt',
        detail: `${by}Kiểm tra giá và lịch trình, rồi bấm “Duyệt” hoặc “Trả về” kèm lý do.`,
      };
    }
    if (status === 'PENDING')
      return { variant: 'info', title: 'Báo giá đang chờ Trưởng BP Thị trường duyệt' };
    return null;
  }
  if (rights.canSendDirect && status !== 'PENDING')
    return {
      variant: 'info',
      title: 'Bạn được gửi báo giá trực tiếp cho khách',
      detail: 'Không cần Trưởng BP Thị trường duyệt. Quản trị có thể thay đổi quyền này.',
    };
  switch (status) {
    case 'PENDING':
      return {
        variant: 'warning',
        title: 'Đang chờ Trưởng BP Thị trường duyệt',
        detail: rights.canSendDirect
          ? 'Báo giá bị khoá sửa trong lúc chờ. Bạn vẫn gửi thẳng cho khách được (yêu cầu duyệt sẽ tự rút).'
          : 'Báo giá bị khoá sửa trong lúc chờ. Rút yêu cầu duyệt nếu cần sửa tiếp.',
      };
    case 'APPROVED':
      return {
        variant: 'success',
        title: 'Trưởng BP Thị trường đã duyệt — có thể gửi khách',
        detail: 'Nếu sửa báo giá, bạn sẽ phải gửi duyệt lại.',
      };
    case 'REJECTED':
      return {
        variant: 'danger',
        title: `Trưởng BP Thị trường đã trả về${latestReject?.actorName ? ` — ${latestReject.actorName}` : ''}`,
        detail: latestReject?.comment
          ? `Lý do: ${latestReject.comment}. Sửa theo góp ý rồi gửi duyệt lại.`
          : 'Sửa theo góp ý rồi gửi duyệt lại.',
      };
    default:
      return {
        variant: 'info',
        title: 'Báo giá cần Trưởng BP Thị trường duyệt trước khi gửi khách',
        detail: 'Hoàn thiện báo giá rồi bấm “Gửi duyệt”.',
      };
  }
}
