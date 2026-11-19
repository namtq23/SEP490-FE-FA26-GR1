import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { addDays } from '@/lib/dates';
import { formatDate, formatNumber } from '@/lib/format';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type { BackendQuotationDetail, BackendQuotationItem } from '../../services/quotation-detail.api';
import { quotationPriceOptions, type QuotationPriceOption } from '../../services/quotation-price-options.api';
import styles from './ApiPendingPricePicker.module.css';

function priceLabel(price: QuotationPriceOption) {
  return (
    formatNumber(price.netPrice, price.currencyCode === 'VND' ? 0 : 2) +
    ' ' +
    price.currencyCode +
    '/' +
    price.pricingUnit
  );
}

/** Dòng phụ để chọn đúng giá ngay trong danh sách: hiệu lực, số HĐ, offer. */
function sourceMeta(price: QuotationPriceOption) {
  return [
    price.validFrom && price.validTo && `${formatDate(price.validFrom)}–${formatDate(price.validTo)}`,
    price.contractNumber ? `HĐ ${price.contractNumber}` : price.validFrom && 'Giá công bố',
    price.offerPrice != null && 'Offer',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function ApiPendingPricePicker({
  detail,
  item,
  choose,
}: {
  detail: BackendQuotationDetail;
  item: BackendQuotationItem;
  choose: (price: QuotationPriceOption | null, manual: boolean) => void;
}) {
  const pending = !!detail.unpricedItemIds?.includes(item.id);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<QuotationPriceOption | 'manual' | 'current'>(
    pending ? 'manual' : 'current',
  );
  const term = useDebouncedValue(search.trim());
  const date = addDays(detail.startDate, (item.dayNumber ?? 1) - 1);
  const query = useQuery({
    queryKey: ['quote-price-options', item.serviceCategory, date, detail.marketSegmentId, term],
    queryFn: () => quotationPriceOptions(item.serviceCategory!, date, detail.marketSegmentId, term),
    enabled: open && !!item.serviceCategory,
  });
  const rows =
    query.data?.data.filter((price) =>
      [detail.currencyCode, detail.exchangeRateBaseCurrency].includes(price.currencyCode),
    ) ?? [];
  const loading = !!item.serviceCategory && (query.isPending || term !== search.trim());
  const label =
    typeof selected === 'object'
      ? selected.serviceName || selected.supplierName
      : selected === 'current'
        ? 'Giữ giá đang dùng'
        : 'Nhập giá thủ công';

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setSearch('');
  }

  function select(source: typeof selected) {
    setSelected(source);
    choose(typeof source === 'object' ? source : null, source === 'manual');
    changeOpen(false);
  }

  return (
    <div className={styles.source}>
      <div className={styles.caption}>
        <span>Nguồn giá</span>
        <span>Ngày dùng {formatDate(date)}</span>
      </div>
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" aria-label="Giá từ Kho giá" className={styles.trigger}>
            <span>{label}</span>
            <ChevronDown aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className={styles.popover} aria-label="Chọn giá dịch vụ">
          <Command shouldFilter={false}>
            <CommandInput
              aria-label="Tìm giá cho dịch vụ"
              placeholder="Tìm nhà cung cấp hoặc dịch vụ…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className={styles.list} aria-label="Nguồn giá và kết quả Kho giá">
              {!pending && (
                <CommandItem value="current" onSelect={() => select('current')}>
                  Giữ giá đang dùng
                  {selected === 'current' && <Check aria-hidden="true" className="ml-auto" />}
                </CommandItem>
              )}
              <CommandItem value="manual" onSelect={() => select('manual')}>
                Nhập giá thủ công
                {selected === 'manual' && <Check aria-hidden="true" className="ml-auto" />}
              </CommandItem>
              {loading ? (
                <p className={styles.status} role="status">
                  Đang tải Kho giá…
                </p>
              ) : query.error ? (
                <div className={styles.status} role="alert">
                  Chưa tải được Kho giá.
                  <Button type="button" size="sm" variant="link" onClick={() => void query.refetch()}>
                    Thử lại
                  </Button>
                </div>
              ) : rows.length === 0 ? (
                <p className={styles.status}>Không tìm thấy giá phù hợp.</p>
              ) : (
                rows.map((price) => (
                  <CommandItem
                    key={price.id}
                    value={String(price.id)}
                    onSelect={() => select(price)}
                    className={styles.option}
                  >
                    <span className={styles.optionText}>
                      <strong>{price.serviceName || price.supplierName}</strong>
                      {price.serviceName && <span>{price.supplierName}</span>}
                      {sourceMeta(price) && <span>{sourceMeta(price)}</span>}
                    </span>
                    <span className={styles.amount}>{priceLabel(price)}</span>
                  </CommandItem>
                ))
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {typeof selected === 'object' && (
        <p className={styles.status}>
          {selected.supplierName} · {priceLabel(selected)}
        </p>
      )}
    </div>
  );
}
