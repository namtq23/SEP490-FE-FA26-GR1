import { useRef, useState } from 'react';
import { FileUp, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useDocumentToMarkdown, useParseTourRequest, useProgressSteps } from '../hooks/use-tour-request-ai';
import type { DocumentMarkdownResult, ParseResult } from '../services/tour-request-ai.types';
import { aiErrorMessage } from '../utils/tour-request-ai';
import { DOCUMENT_ACCEPT, documentSummary } from '../utils/document-file';
import s from './TourRequestUi.module.css';

const MIN = 20;
/** BE tách yêu cầu tối đa 8000 ký tự (AI_MAX_INPUT_CHARS); Markdown từ PDF có thể dài hơn để saler cắt bớt. */
const MAX = 8000;
const EDIT_MAX = 60_000;
const STEPS = ['Đang đọc yêu cầu…', 'Đang nhận diện khu vực, số khách, ngân sách…', 'Sắp xong…'] as const;
const FILE_STEPS = [
  'Đang tải file…',
  'Đang lấy chữ và bảng từ các trang…',
  'Đang đọc chữ trong các trang ảnh…',
  'PDF nhiều trang ảnh đọc lâu hơn, chờ thêm chút…',
] as const;

/**
 * Bước 1 của trợ lý tạo chuyến: saler dán email/WeChat (Trung, Hàn, Anh…) hoặc tải file PDF/Word đối tác gửi.
 * File được đọc thành Markdown (PDF: trang ảnh do AI đọc; Word: lấy chữ + bảng) và đổ vào ô văn bản để saler xem/sửa trước khi
 * bấm "Đọc yêu cầu". Lỗi AI (tắt, hết hạn mức, đọc không được) vẫn cho nhập tay.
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
  const [pdf, setPdf] = useState<DocumentMarkdownResult>();
  const parse = useParseTourRequest();
  const toMarkdown = useDocumentToMarkdown();
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = parse.isPending || toMarkdown.isPending;
  const textStep = useProgressSteps(parse.isPending, STEPS);
  const fileStep = useProgressSteps(toMarkdown.isPending, FILE_STEPS, 4000);
  const step = textStep ?? fileStep;
  const error = parse.error ?? toMarkdown.error;
  const length = text.trim().length;
  const tooLong = length > MAX;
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
            Dán nguyên văn email/tin nhắn (tiếng Trung, Hàn, Anh…) hoặc tải file PDF/Word. File được chuyển
            thành văn bản để bạn xem, sửa rồi mới bấm Đọc yêu cầu. Email, số điện thoại, hộ chiếu trong văn
            bản được che trước khi gửi AI.
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            const value = text.trim().slice(0, MAX);
            toMarkdown.reset();
            parse.mutate({ text: value }, { onSuccess: (parsed) => onParsed({ text: value, parsed }) });
          }}
        >
          {pdf && (
            <Banner
              variant={pdf.warnings.length ? 'warning' : 'info'}
              title={`Đã đọc ${pdf.fileName}${pdf.cached ? ' (kết quả đọc trước đó)' : ''}`}
              detail={[documentSummary(pdf), ...pdf.warnings].join(' ')}
            />
          )}
          <Textarea
            aria-label="Văn bản yêu cầu của đối tác"
            className={s.source}
            rows={pdf ? 14 : 10}
            maxLength={EDIT_MAX}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
            placeholder="vd 30位台灣旅客 + 2位領隊，1月20–23日，河內–下龍灣–寧平，四星酒店…"
          />
          <p className={tooLong ? s.error : s.subtle}>
            {length}/{MAX} ký tự
            {length > 0 && length < MIN ? ` · cần ít nhất ${MIN} ký tự` : ''}
            {tooLong
              ? ' · chỉ gửi 8000 ký tự đầu: xoá bớt phần quảng cáo, ảnh để AI đọc đủ lịch trình'
              : ' · hoặc tải file PDF/Word ≤ 10 MB'}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept={DOCUMENT_ACCEPT}
            hidden
            aria-label="Chọn file PDF hoặc Word yêu cầu của đối tác"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              parse.reset();
              toMarkdown.mutate(file, {
                onSuccess: (result) => {
                  setPdf(result);
                  setText(result.markdown);
                },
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
              {toMarkdown.isPending ? 'Đang đọc file…' : pdf ? 'Tải file khác' : 'Tải file PDF/Word'}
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
