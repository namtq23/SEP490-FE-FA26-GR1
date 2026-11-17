import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import {
  quotationPriceOptions,
  type QuotationPriceOption,
} from '@/features/quotes/services/quotation-price-options.api';
import { unitLabel } from '../utils/tour-items';
import type { ChosenPrice } from '../utils/quote-rows';
import type { ServiceCategory } from '../services/tours.types';

const money = (n: number, currency: string) =>
  n.toLocaleString('vi-VN', { maximumFractionDigits: currency === 'VND' ? 0 : 2 });

function toChosenPrice(p: QuotationPriceOption): ChosenPrice {
  return {
    id: p.id,
    supplier: p.supplierName,
    service: p.serviceName,
    unit: p.pricingUnit,
    label: `${money(p.netPrice, p.currencyCode)} ${p.currencyCode}/${unitLabel(p.pricingUnit)}`,
  };
}

/**
 * Chọn NCC & giá từ Kho giá cho một dòng của báo giá (dòng gõ tay trong tour, chưa có giá hoặc nhiều
 * giá cùng khớp). Chỉ hiện giá còn hiệu lực đúng ngày dùng và phân khúc của đoàn; khi tạo báo giá BE
 * gắn NCC đó vào chương trình riêng của đoàn — tour mẫu không đổi.
 */
export function QuotePriceChooser({
  category,
  date,
  segmentId,
  current,
  label,
  onChoose,
}: {
  category: ServiceCategory | null;
  /** Ngày dùng dịch vụ (ngày khởi hành + số ngày); null khi chưa chọn ngày / phân khúc. */
  date: string | null;
  segmentId: number | null;
  current: ChosenPrice | null | undefined;
  label: string;
  onChoose: (price: ChosenPrice) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim());
  const ready = !!category && !!date && !!segmentId;
  const query = useQuery({
    queryKey: ['tour-quote-price-options', category, date, segmentId, term],
    queryFn: () => quotationPriceOptions(category!, date!, segmentId!, term),
    enabled: open && ready,
  });
  const rows = query.data?.data ?? [];
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!ready}
          title={ready ? undefined : 'Chọn ngày khởi hành và thị trường khách trước'}
        >
          <Link2 aria-hidden /> {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Tìm NCC hoặc dịch vụ…" value={search} onValueChange={setSearch} />
          <CommandList>
            {query.isFetching && !query.data ? (
              <p className="px-3 py-4 text-caption text-ink-3">Đang tải giá…</p>
            ) : query.isError ? (
              <p className="px-3 py-4 text-caption text-danger">{query.error.message}</p>
            ) : (
              <CommandEmpty>Không có giá còn hiệu lực cho ngày và thị trường này.</CommandEmpty>
            )}
            {rows.map((p) => (
              <CommandItem
                key={p.id}
                value={String(p.id)}
                onSelect={() => {
                  onChoose(toChosenPrice(p));
                  setOpen(false);
                }}
              >
                <Check aria-hidden className={current?.id === p.id ? 'opacity-100' : 'opacity-0'} />
                <span className="grid min-w-0">
                  <span className="truncate">{p.serviceName || p.supplierName}</span>
                  <span className="text-caption text-ink-3">
                    {p.supplierName} · {toChosenPrice(p).label}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
