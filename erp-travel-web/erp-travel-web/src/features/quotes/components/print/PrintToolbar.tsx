import { ArrowLeft, Download, MessageSquareText, Printer } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface PrintToolbarProps {
  quoteId: string;
  code: string;
  onCopy: () => void;
  copyDisabled: boolean;
}

/** Thanh công cụ Trình xuất (không in): quay lại · Sao chép cho WeChat/Zalo · Tải PDF · In (Ctrl+P). */
export function PrintToolbar({ quoteId, code, onCopy, copyDisabled }: PrintToolbarProps) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-rule bg-paper px-6 py-2 print:hidden">
      <Link
        to={`/quotes/${quoteId}`}
        className="inline-flex items-center gap-1.5 rounded-sm text-table text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ArrowLeft aria-hidden className="size-4" /> Quay lại{' '}
        <span className="font-mono text-mono">{code}</span>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" onClick={onCopy} disabled={copyDisabled}>
          <MessageSquareText aria-hidden /> Sao chép cho WeChat/Zalo
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" onClick={() => window.print()}>
              <Download aria-hidden /> Tải PDF
            </Button>
          </TooltipTrigger>
          <TooltipContent>Chọn “Lưu dưới dạng PDF” trong hộp thoại in</TooltipContent>
        </Tooltip>
        <Button onClick={() => window.print()}>
          <Printer aria-hidden /> In (Ctrl+P)
        </Button>
      </div>
    </header>
  );
}
