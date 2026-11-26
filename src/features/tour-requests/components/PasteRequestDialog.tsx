import { useRef, useState } from 'react';
import { FileUp, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useParseTourRequest, useParseTourRequestFile, useProgressSteps } from '../hooks/use-tour-request-ai';
import type { ParseResult } from '../services/tour-request-ai.types';
import { aiErrorMessage } from '../utils/tour-request-ai';
import s from './TourRequestUi.module.css';

const MIN = 20;
const MAX = 8000;
const STEPS = ['Đang đọc yêu cầu…', 'Đang nhận diện khu vực, số khách, ngân sách…', 'Sắp xong…'] as const;
const FILE_STEPS = [
  'Đang tải file PDF…',
  'Đang lấy chữ từ các trang…',
  'Đang nhận diện khu vực, số khách, ngân sách…',
  'PDF scan đọc lâu hơn, chờ thêm chút…',
] as const;

/**
 * Bước 1 của trợ lý tạo chuyến: saler dán email/WeChat (Trung, Hàn, Anh…) hoặc tải file PDF đối tác gửi →
 * BE tách thành bản nháp. Lỗi AI (tắt, hết hạn mức, đọc không được) vẫn cho nhập tay.
 */
export function PasteRequestDialog({
  close,
  onParsed,
  onManual,
}: {
  close: () => void;
  onParsed: (source: { text: string; parsed: ParseResult }) => void;
  onManual: () => void;
}) {
  const [text, setText] = useState('');
  const parse = useParseTourRequest();
  const parseFile = useParseTourRequestFile();
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = parse.isPending || parseFile.isPending;
  const textStep = useProgressSteps(parse.isPending, STEPS);
  const fileStep = useProgressSteps(parseFile.isPending, FILE_STEPS, 3000);
  const step = textStep ?? fileStep;
  const error = parse.error ?? parseFile.error;
  const length = text.trim().length;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent className={s.dialog} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Dán yêu cầu đối tác</DialogTitle>
          <DialogDescription>
            Dán nguyên văn email hoặc tin nhắn (tiếng Trung, Hàn, Anh…), hoặc tải file PDF đối tác gửi. Trợ lý
            điền sẵn form, bạn xem lại rồi mới lưu. Email, số điện thoại, hộ chiếu trong chữ được che trước
            khi gửi AI.
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            const value = text.trim();
            parseFile.reset();
            parse.mutate({ text: value }, { onSuccess: (parsed) => onParsed({ text: value, parsed }) });
          }}
        >
          <Textarea
            aria-label="Văn bản yêu cầu của đối tác"
            className={s.source}
            rows={10}
            maxLength={MAX}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
            placeholder="vd 30位台灣旅客 + 2位領隊，1月20–23日，河內–下龍灣–寧平，四星酒店…"
          />
          <p className={s.subtle}>
            {length}/{MAX} ký tự{length > 0 && length < MIN ? ` · cần ít nhất ${MIN} ký tự` : ''} · hoặc tải
            PDF ≤ 10 MB (PDF scan: AI đọc ảnh 6 trang đầu)
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            aria-label="Chọn file PDF yêu cầu của đối tác"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              parse.reset();
              parseFile.mutate(file, {
                onSuccess: (parsed) => onParsed({ text: parsed.text, parsed }),
              });
            }}
          />
          {step && (
            <p role="status" className={s.progress}>
              <Sparkles aria-hidden size={16} /> {step}
            </p>
          )}
          {error && (
            <Banner
              variant="warning"
              title="Trợ lý chưa đọc được"
              detail={aiErrorMessage(error)}
              action={
                <Button type="button" size="sm" variant="outline" onClick={onManual}>
                  Nhập tay
                </Button>
              }
            />
          )}
          <div className={s.actions}>
            <Button type="button" variant="outline" disabled={busy} onClick={onManual}>
              Nhập tay
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
              <FileUp aria-hidden />
              {parseFile.isPending ? 'Đang đọc PDF…' : 'Tải file PDF'}
            </Button>
            <Button type="submit" disabled={busy || length < MIN}>
              <Sparkles aria-hidden />
              {parse.isPending ? 'Đang đọc…' : 'Đọc yêu cầu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
