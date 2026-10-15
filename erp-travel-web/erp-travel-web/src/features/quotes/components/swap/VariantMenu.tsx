import { ChevronDown, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { OptionCode, Quotation, QuotationItem } from '../../services/quotation.types';
import { nextOptionCode, optionCodes, optionNames, optionOf, optionTitle } from '../../utils/tour-options';

interface VariantMenuProps {
  quote: Quotation;
  item: QuotationItem;
  disabled: boolean;
  onPick: (target: OptionCode | 'new') => void;
}

/** "Thêm làm phương án": đưa lựa chọn đang chọn vào phương án B/C có sẵn hoặc tạo phương án mới. */
export function VariantMenu({ quote, item, disabled, onPick }: VariantMenuProps) {
  const names = optionNames(quote);
  const own = optionOf(item);
  const targets = optionCodes(quote).filter((c) => c !== 'A' && c !== own);
  const next = nextOptionCode(quote);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled || (!targets.length && !next)}>
          <Layers aria-hidden /> Thêm làm phương án <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-caption text-ink-3">
          Dòng này giữ nguyên; lựa chọn mới chỉ dùng trong phương án được chọn
        </DropdownMenuLabel>
        {targets.map((code) => (
          <DropdownMenuItem key={code} onSelect={() => onPick(code)}>
            Vào phương án {optionTitle(code, names)}
          </DropdownMenuItem>
        ))}
        {next && <DropdownMenuItem onSelect={() => onPick('new')}>Tạo phương án {next} mới</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
