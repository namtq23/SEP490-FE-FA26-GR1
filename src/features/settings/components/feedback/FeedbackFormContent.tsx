import { Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { FeedbackQuestion } from '@/features/quotes/services/quotation-feedback.api';
import { downloadBlob } from '@/lib/xlsx';
import { buildGoogleFormScript, buildWenjuanxingText } from '../../utils/feedback-form-content';

const copy = async (text: string, what: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${what}`);
  } catch {
    toast.error('Trình duyệt không cho sao chép; hãy tải file về.');
  }
};

const kindText = (q: FeedbackQuestion) =>
  q.kind === 'rating'
    ? 'Thang 1–5'
    : q.code === 'RECOMMEND'
      ? 'Thang 0–10'
      : q.code === 'BEST' || q.code === 'IMPROVE'
        ? 'Đoạn văn'
        : q.code === 'CONSENT'
          ? 'Một lựa chọn'
          : q.code === 'TOUR_CODE'
            ? 'Trả lời ngắn · bắt buộc'
            : 'Trả lời ngắn';

/** UC-D04: nội dung form sinh từ bộ câu hỏi đang dùng — script tạo Google Form và danh sách cho 问卷星. */
export function FeedbackFormContent({ questions }: { questions: FeedbackQuestion[] }) {
  const script = buildGoogleFormScript(questions);
  const wjx = buildWenjuanxingText(questions);

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col divide-y divide-rule rounded-md border border-rule">
        {questions.map((q, i) => (
          <li key={q.code} className="flex items-start gap-3 px-3 py-2">
            <span className="w-6 shrink-0 text-right text-caption text-ink-3 tabular-nums">{i + 1}</span>
            <span className="flex-1 text-body text-ink">
              {q.title}
              <span className="block text-caption text-ink-3">{kindText(q)}</span>
            </span>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => void copy(q.title, `câu ${i + 1}`)}
              aria-label={`Sao chép tiêu đề câu ${i + 1}`}
            >
              <Copy aria-hidden />
            </Button>
          </li>
        ))}
      </ol>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-md border border-rule p-4">
          <h3 className="font-serif text-body font-semibold text-ink">Tạo Google Form tự động</h3>
          <ol className="list-decimal pl-5 text-caption text-ink-2">
            <li>Mở script.google.com bằng tài khoản Google của công ty → New project.</li>
            <li>Bấm “Sao chép script” bên dưới, dán vào trình soạn thảo → Run (hàm taoFormFeedbackBBK) → cấp quyền.</li>
            <li>Mở Execution log, chép “Link form” và “Link điền sẵn” vào mục 2 ở trên.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void copy(script, 'script Google Form')}>
              <Copy aria-hidden /> Sao chép script
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadBlob(new Blob([script], { type: 'text/plain;charset=utf-8' }), 'tao-form-feedback-bbk.gs')}
            >
              <Download aria-hidden /> Tải file .gs
            </Button>
          </div>
        </section>
        <section className="flex flex-col gap-2 rounded-md border border-rule p-4">
          <h3 className="font-serif text-body font-semibold text-ink">Tạo phiếu 问卷星</h3>
          <p className="text-caption text-ink-2">
            问卷星 không có cách tạo tự động miễn phí. Sao chép danh sách (tiêu đề + kiểu câu theo tên của 问卷星) rồi
            tạo lần lượt từng câu, giữ đúng thứ tự.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void copy(wjx, 'danh sách câu hỏi')}>
              <Copy aria-hidden /> Sao chép danh sách
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadBlob(new Blob([wjx], { type: 'text/plain;charset=utf-8' }), 'cau-hoi-wenjuanxing.txt')}
            >
              <Download aria-hidden /> Tải file .txt
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
