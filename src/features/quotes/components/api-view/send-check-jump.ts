import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { SendCheckIssue } from '../../services/quotation-send-check.api';
import type { Quotation } from '../../services/quotation.types';
import type { QuoteWarning } from '../../utils/pricing.types';

/** Mục chặn/cảnh báo về tổng tiền: cuộn tới thẻ giá/khách. */
export const MARGIN_CODES = new Set(['SALE_BELOW_COST', 'BELOW_MARGIN_FLOOR', 'MARKUP_OUT_OF_SEGMENT_RANGE']);

/**
 * Id dòng trên bảng lịch trình của một dòng BE: dòng thuộc nhiều phương án hiện thành `12@A`, `12@B`
 * → ưu tiên bản của phương án đang chọn.
 */
export function rowIdOf(quote: Quotation, itemId: number): string | undefined {
  const rows = quote.items.filter((i) => String(i.id).split('@')[0] === String(itemId));
  return (rows.find((i) => String(i.id).endsWith(`@${quote.selectedOption}`)) ?? rows[0])?.id;
}

/** Đổi mục của hộp kiểm tra trước khi gửi (UC-Q03) thành cảnh báo mà `useBuilderView.jump` hiểu. */
export function toJumpTarget(
  quote: Quotation,
  detail: BackendQuotationDetail,
  issue: SendCheckIssue,
): QuoteWarning | null {
  if (issue.itemId) {
    const rowId = rowIdOf(quote, issue.itemId);
    if (rowId) return { code: 'line_flag', message: issue.message, itemId: rowId };
    // Dòng không hiện trên bảng (vd dịch vụ chờ giá chưa được cộng) → cuộn tới ngày của dòng.
    const day = issue.dayNumber ?? detail.items.find((i) => i.id === issue.itemId)?.dayNumber;
    if (day) return { code: 'night_without_hotel', message: issue.message, dayNo: day };
  }
  if (issue.dayNumber) return { code: 'night_without_hotel', message: issue.message, dayNo: issue.dayNumber };
  if (MARGIN_CODES.has(issue.code)) return { code: 'margin_below_floor', message: issue.message };
  return null;
}

export function jumpToIssue(
  jump: (w: QuoteWarning) => void,
  quote: Quotation,
  detail: BackendQuotationDetail,
  issue: SendCheckIssue,
) {
  const target = toJumpTarget(quote, detail, issue);
  // Chờ hộp thoại đóng (trả focus) rồi mới cuộn, để focus không bị kéo về nút "Đánh dấu đã gửi".
  if (target) window.setTimeout(() => jump(target), 50);
}
