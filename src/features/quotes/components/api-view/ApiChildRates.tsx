import { Baby } from 'lucide-react';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { CHILD_RATES, childPrice } from '../../utils/child-pricing';

const BAND_LABEL: Record<(typeof CHILD_RATES)[number]['band'], string> = {
  UNDER_3: 'Dưới 3 tuổi',
  AGE_3_6: '3 – dưới 6 tuổi, ngủ chung giường',
  AGE_6_12: '6 – dưới 12 tuổi, ngủ chung giường',
  OWN_BED: 'Trẻ em ngủ giường riêng',
};

const rateText = (rate: number) =>
  rate <= 0 ? 'Miễn phí' : rate >= 1 ? 'Như người lớn' : `${Math.round(rate * 100)}% giá đoàn`;

/**
 * Giá trẻ em theo chính sách công ty, tính từ giá bán/khách của từng phương án (không đổi tổng báo giá):
 * trẻ ngủ chung giường không vào số khách; trẻ ngủ giường riêng thì tăng "Số khách trả tiền".
 */
export function ApiChildRates({
  detail,
  money,
}: {
  detail: BackendQuotationDetail;
  money: (n: number) => string;
}) {
  const options = detail.options.length
    ? detail.options.map((o) => ({ code: o.code, price: o.pricePerPerson }))
    : [{ code: '', price: detail.pricePerPerson }];
  const multi = options.length > 1;
  return (
    <div className="mt-3 border-t border-rule pt-2">
      <p className="text-body font-semibold">
        <Baby aria-hidden className="mr-1 inline size-4" /> Giá trẻ em ({detail.currencyCode}/trẻ)
      </p>
      <table className="mt-2 w-full text-caption">
        <thead className="text-ink-3">
          <tr>
            <th className="py-1 text-left font-normal">Độ tuổi</th>
            <th className="py-1 text-left font-normal">Mức giá</th>
            {options.map((o) => (
              <th key={o.code} className="py-1 text-right font-normal">
                {multi ? `PA ${o.code}` : 'Giá/trẻ'}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CHILD_RATES.map(({ band, rate }) => (
            <tr key={band} className="border-t border-rule">
              <td className="py-1">{BAND_LABEL[band]}</td>
              <td className="py-1 text-ink-3">{rateText(rate)}</td>
              {options.map((o) => (
                <td key={o.code} className="num py-1 text-right">
                  {rate <= 0 ? '—' : money(childPrice(o.price, rate))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-caption text-ink-3">
        Báo giá chỉ tính số khách, không tính trẻ em. Bảng này là chính sách ghi chung trên bản gửi khách,
        không cần nhập số trẻ.
      </p>
    </div>
  );
}
