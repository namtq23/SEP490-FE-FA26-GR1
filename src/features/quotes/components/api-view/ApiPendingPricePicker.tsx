import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { quotationPriceOptions, type QuotationPriceOption } from '../../services/quotation-price-options.api';
import { addDays } from '@/lib/dates';
import type { BackendQuotationDetail, BackendQuotationItem } from '../../services/quotation-detail.api';

export function ApiPendingPricePicker({
  detail,
  item,
  choose,
}: {
  detail: BackendQuotationDetail;
  item: BackendQuotationItem;
  choose: (price: QuotationPriceOption | null, manual: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const pending = !!detail.unpricedItemIds?.includes(item.id);
  const date = addDays(detail.startDate, (item.dayNumber ?? 1) - 1);
  const query = useQuery({
    queryKey: ['quote-price-options', item.serviceCategory, date, detail.marketSegmentId, search],
    queryFn: () => quotationPriceOptions(item.serviceCategory!, date, detail.marketSegmentId, search),
    enabled: !!item.serviceCategory,
  });
  const rows =
    query.data?.data.filter((p) =>
      [detail.currencyCode, detail.exchangeRateBaseCurrency].includes(p.currencyCode),
    ) ?? [];
  return (
    <div>
      <p>Chọn giá Kho giá theo ngày {date}, hoặc nhập giá đã xác nhận bên dưới.</p>
      <Input
        aria-label="Tìm giá cho dịch vụ"
        placeholder="Tìm nhà cung cấp hoặc dịch vụ…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        aria-label="Giá từ Kho giá"
        value={selected}
        onChange={(e) => {
          setSelected(e.target.value);
          choose(
            rows.find((p) => p.id === Number(e.target.value)) ?? null,
            pending || e.target.value === 'manual',
          );
        }}
      >
        <option value="">{pending ? 'Nhập giá thủ công' : 'Giữ giá đang dùng'}</option>
        {!pending && <option value="manual">Nhập giá đã xác nhận thủ công</option>}
        {rows.map((p) => (
          <option value={p.id} key={p.id}>
            {p.supplierName} · {p.serviceName} · {p.netPrice} {p.currencyCode}/{p.pricingUnit}
          </option>
        ))}
      </select>
      {query.error && (
        <p role="alert">
          {query.error.message}
          <Button type="button" variant="link" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </p>
      )}
    </div>
  );
}
