import { Copy, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { feedbackFormUrl } from '@/features/feedback-form/utils/feedback-form';
import { useGroupFeedbackForm } from '../../hooks/use-quotation-feedback';

/** Link + QR form feedback của đoàn (form của hệ thống): gửi khách qua chat hoặc HDV cho quét tại chỗ. */
export function FeedbackFormCard({ quoteId }: { quoteId: string }) {
  const form = useGroupFeedbackForm(quoteId);
  const url = form.data ? feedbackFormUrl(form.data.token) : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Đã sao chép link');
    } catch {
      toast.error('Trình duyệt không cho sao chép link');
    }
  };
  if (form.isPending) return <Skeleton className="h-36 w-full" />;
  if (form.error) return <p className="text-caption text-danger">{form.error.message}</p>;
  return (
    <section
      className="flex flex-wrap items-center gap-4 rounded-md border border-rule p-4"
      aria-label="Form feedback của đoàn"
    >
      <div className="bg-white rounded p-2">
        <QRCodeSVG value={url} size={112} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-body font-semibold text-ink">Form feedback</h3>
          <span
            className={
              form.data.open
                ? 'rounded-full bg-success-wash px-2 py-0.5 text-caption text-success'
                : 'rounded-full bg-sheet-2 px-2 py-0.5 text-caption text-ink-3'
            }
          >
            {form.data.open ? 'Đang nhận phản hồi' : 'Chưa mở / đã đóng'}
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <code className="min-w-0 flex-1 truncate rounded bg-sheet-2 px-2 py-1 text-mono text-ink-2">
            {url}
          </code>
          <Button size="icon" variant="ghost" onClick={() => void copy()} aria-label="Sao chép link">
            <Copy aria-hidden />
          </Button>
          <Button size="icon" variant="ghost" asChild>
            <a href={url} target="_blank" rel="noreferrer" aria-label="Mở form">
              <ExternalLink aria-hidden />
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
