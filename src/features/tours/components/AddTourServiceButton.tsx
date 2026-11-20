import { Building2, ChevronDown, PenLine, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function AddTourServiceButton({
  disabled,
  onChooseSupplier,
  onAddRequirement,
}: {
  disabled: boolean;
  onChooseSupplier: () => void;
  onAddRequirement: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled}>
          <Plus aria-hidden /> Thêm dịch vụ <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuItem onSelect={onChooseSupplier}>
          <Building2 aria-hidden />
          <span>
            Chọn từ nhà cung cấp
            <span className="block text-xs text-muted-foreground">Chọn NCC và dịch vụ có sẵn.</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onAddRequirement}>
          <PenLine aria-hidden />
          <span>
            Nhập yêu cầu dự kiến
            <span className="block text-xs text-muted-foreground">Chưa chốt NCC, ví dụ khách sạn 5 sao.</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
