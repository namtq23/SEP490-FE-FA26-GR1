import { Copy } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Quotation } from '../../services/quotation.types';
import { buildChatText } from '../../utils/chat-text';
import type { ExportOptions } from '../../utils/export-options';
import type { TierRow } from '../../utils/pax-tiers';
import { buildPrintModel, type PrintLookups } from '../../utils/print-content';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { ExportFields, type ExportOptionChoice } from './ExportFields';

export interface CopyTextDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: Quotation;
  code: string;
  calculation: QuotationCalculation;
  lookups: PrintLookups | undefined;
  tierRows: TierRow[] | undefined;
  focPerPaying: number;
  value: ExportOptions;
  onChange: (patch: Partial<ExportOptions>) => void;
}

/** Báo giá mock: dựng text từ mô hình mock rồi giao cho khung hiển thị chung. */
export function CopyTextDialog(props: CopyTextDialogProps) {
  const { quote, calculation, lookups, value } = props;
  const text = useMemo(() => {
    if (!lookups) return '';
    const model = buildPrintModel(quote, calculation, value.lang, lookups, {
      options: value.options,
      detail: value.detail,
      tiers: value.tiers ? props.tierRows : null,
      focPerPaying: props.focPerPaying,
    });
    return buildChatText({ model, code: props.code, lang: value.lang, departureDate: quote.departureDate });
  }, [quote, calculation, lookups, value, props.tierRows, props.focPerPaying, props.code]);
  return (
    <CopyTextView
      open={props.open}
      onOpenChange={props.onOpenChange}
      text={text}
      ready={!!lookups}
      options={calculation.options.filter((o) => o.complete)}
      value={value}
      onChange={props.onChange}
    />
  );
}

export interface CopyTextViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  text: string;
  ready: boolean;
  options: ExportOptionChoice[];
  value: ExportOptions;
  onChange: (patch: Partial<ExportOptions>) => void;
  tiersDisabledReason?: string;
}

/** "Sao chép cho WeChat/Zalo": xem trước text thuần theo ngôn ngữ → clipboard + toast. Không có giá vốn/lãi. */
export function CopyTextView(props: CopyTextViewProps) {
  const { text, value } = props;
  const area = useRef<HTMLTextAreaElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Đã sao chép', { description: 'Dán vào WeChat/Zalo để gửi đối tác' });
      props.onOpenChange(false);
    } catch {
      area.current?.select();
      toast.error('Trình duyệt chặn sao chép — đã chọn sẵn văn bản, nhấn Ctrl+C');
    }
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Sao chép cho WeChat/Zalo</DialogTitle>
          <DialogDescription>
            Text thuần gọn để dán vào chat — chỉ giá bán, không có giá vốn hay lãi. Tuỳ chọn được nhớ cho báo
            giá này.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-[15rem_minmax(0,1fr)]">
          <ExportFields
            value={value}
            onChange={props.onChange}
            options={props.options}
            idPrefix="copy"
            tiersDisabledReason={props.tiersDisabledReason}
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="copy-preview" className="text-label tracking-[0.06em] text-ink-3">
              Xem trước · {text.split('\n').length} dòng
            </Label>
            <Textarea
              id="copy-preview"
              ref={area}
              readOnly
              value={props.ready ? text : 'Đang chuẩn bị…'}
              lang={value.lang === 'zh' ? 'zh-CN' : value.lang}
              className="h-96 resize-none bg-sheet-2 font-sans text-table leading-relaxed whitespace-pre-wrap"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => props.onOpenChange(false)}>
            Đóng
          </Button>
          <Button onClick={() => void copy()} disabled={!props.ready || !text}>
            <Copy aria-hidden /> Sao chép
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
