import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { ApiQuotationHeaderPatch, QuotationCommand } from '../../services/quotation-workspace.api';
import { headerPatchOf } from '../../utils/header-patch';
import { ApiPriceTarget } from './ApiPriceTarget';

interface Props {
  quotationId: string;
  detail: BackendQuotationDetail;
  currency: string;
  money: (n: number) => string;
  editable: boolean;
  pending: boolean;
  run: (command: QuotationCommand) => void;
  /** Số dòng tính vào giá. */
  includedCount: number;
  /** Số dòng đang tính theo markup chung (0 → không tính ngược được giá mục tiêu). */
  adjustableCount: number;
}

/**
 * UC-Q08: giá mục tiêu/làm tròn. Áp dụng đi qua cùng lệnh sửa thông tin đoàn.
 * "Gợi ý ngưỡng giá" (ApiPriceSuggestions) đang ẩn theo yêu cầu, component vẫn giữ để bật lại khi cần.
 */
export function ApiPriceAdvice({
  quotationId,
  detail,
  currency,
  money,
  editable,
  pending,
  run,
  includedCount,
  adjustableCount,
}: Props) {
  const apply = (change: Partial<ApiQuotationHeaderPatch>) =>
    run({ kind: 'header', input: headerPatchOf(detail, change) });
  return (
    <ApiPriceTarget
      quotationId={quotationId}
      editable={editable}
      pending={pending}
      money={money}
      currency={currency}
      includedCount={includedCount}
      adjustableCount={adjustableCount}
      applyMarkup={(markupPercent) => apply({ markupPercent })}
    />
  );
}
