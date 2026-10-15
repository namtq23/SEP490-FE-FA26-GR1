import { Building2, Database, FilePlus2, FileSpreadsheet, FileText, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import { CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { usePriceSheets } from '@/features/price-sheets/hooks/use-price-sheets';
import { useQuotations } from '@/features/quotes/hooks/use-quotes';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';

/** Kết quả ⌘K: lệnh nhanh theo quyền + NCC/khách sạn, bảng giá, báo giá. Kết quả ngoài quyền không hiện. */
export function CommandResults({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const { can, user } = usePermissions();
  const suppliers = useSuppliers();
  const sheets = usePriceSheets();
  const quotes = useQuotations(can('quotes.view_all') ? {} : { ownerId: user?.id }, can('quotes.view'));

  const go = (to: string) => {
    onDone();
    navigate(to);
  };

  const loading = suppliers.isLoading || sheets.isLoading || quotes.isLoading;

  return (
    <CommandList>
      {loading ? (
        <div className="flex flex-col gap-2 p-3" aria-busy="true" aria-label="Đang tải">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : (
        <CommandEmpty>Không có kết quả phù hợp.</CommandEmpty>
      )}
      <CommandGroup heading="Lệnh nhanh">
        {can('quotes.edit') && (
          <CommandItem value="lenh tao bao gia" onSelect={() => go('/quotes/new')}>
            <FilePlus2 aria-hidden /> Tạo báo giá
          </CommandItem>
        )}
        {can('price_sheets.edit') && (
          <CommandItem value="lenh tao bang gia" onSelect={() => go('/price-sheets/new')}>
            <PlusCircle aria-hidden /> Tạo bảng giá
          </CommandItem>
        )}
        {can('rates.view') && (
          <CommandItem value="lenh mo kho gia" onSelect={() => go('/rates')}>
            <Database aria-hidden /> Mở Kho giá
          </CommandItem>
        )}
      </CommandGroup>
      {can('suppliers.view') && (
        <CommandGroup heading="Nhà cung cấp">
          {suppliers.data?.map(({ supplier, regionName }) => (
            <CommandItem
              key={supplier.id}
              value={`ncc ${supplier.code} ${supplier.name} ${supplier.nameEn ?? ''}`}
              onSelect={() => go(`/suppliers/${supplier.id}`)}
            >
              <Building2 aria-hidden />
              <span className="truncate">{supplier.name}</span>
              <span className="ml-auto text-caption text-ink-3">
                {SERVICE_TYPE_LABELS[supplier.type]} · {regionName}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {can('price_sheets.view') && (
        <CommandGroup heading="Bảng giá">
          {sheets.data?.map((row) => (
            <CommandItem
              key={row.sheet.id}
              value={`bang gia ${row.supplierName} ${row.seasonName} ${row.contractCode}`}
              onSelect={() => go(`/price-sheets/${row.sheet.id}`)}
            >
              <FileSpreadsheet aria-hidden />
              <span className="truncate">
                {row.supplierName} — {row.seasonName}
              </span>
              <span className="ml-auto font-mono text-mono text-ink-3">{row.contractCode}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {can('quotes.view') && (
        <CommandGroup heading="Báo giá">
          {quotes.data?.map(({ quote }) => (
            <CommandItem
              key={quote.id}
              value={`bao gia ${quote.code} ${quote.partnerName} ${quote.tourName}`}
              onSelect={() => go(`/quotes/${quote.id}`)}
            >
              <FileText aria-hidden />
              <span className="truncate">
                {quote.partnerName} — {quote.tourName}
              </span>
              <span className="ml-auto font-mono text-mono text-ink-3">{quote.code}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </CommandList>
  );
}
