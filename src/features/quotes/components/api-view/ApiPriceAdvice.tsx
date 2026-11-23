import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { ApiQuotationHeaderPatch, QuotationCommand } from '../../services/quotation-workspace.api';
import { headerPatchOf } from '../../utils/header-patch';
import { ApiPriceSuggestions } from './ApiPriceSuggestions';
import { ApiPriceTarget } from './ApiPriceTarget';

interface Props {
  quotationId: string;
  detail: BackendQuotationDetail;
  currency: string;
  money: (n: number) => string;
  editable: boolean;
  pending: boolean;
  run: (command: QuotationCommand) => void;
}

/** UC-Q08: gợi ý ngưỡng + giá mục tiêu/làm tròn. Áp dụng đi qua cùng lệnh sửa thông tin đoàn. */
export function ApiPriceAdvice({ quotationId, detail, currency, money, editable, pending, run }: Props) {
  const apply = (change: Partial<ApiQuotationHeaderPatch>) =>
    run({ kind: 'header', input: headerPatchOf(detail, change) });
  return (
    <>
      {editable && (
        <ApiPriceSuggestions
          quotationId={quotationId}
          editable={editable}
          pending={pending}
          money={money}
          currency={currency}
          apply={apply}
        />
      )}
      <ApiPriceTarget
        quotationId={quotationId}
        editable={editable}
        pending={pending}
        money={money}
        currency={currency}
        applyMarkup={(markupPercent) => apply({ markupPercent })}
      />
    </>
  );
}
