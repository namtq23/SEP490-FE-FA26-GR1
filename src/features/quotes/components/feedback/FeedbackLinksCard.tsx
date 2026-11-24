import { Copy, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useQuotationFeedbackLinks } from '../../hooks/use-quotation-feedback';

const LABEL = { GOOGLE_FORM: 'Google Form (khách quốc tế)', WENJUANXING: '问卷星 (khách Trung Quốc)' } as const;

/** UC-D04: link form riêng của tour (đã điền sẵn mã tour) để gửi khách hoặc làm QR cho HDV. */
export function FeedbackLinksCard({ quoteId, tourCode }: { quoteId: string; tourCode: string }) {
  const links = useQuotationFeedbackLinks(quoteId);
  const { can } = usePermissions();

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Đã sao chép link');
    } catch {
      toast.error('Trình duyệt không cho sao chép link');
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-md border border-rule p-4" aria-label="Link form feedback của tour">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-section text-ink">Link form của tour này</h2>
        {can('catalog.view') && (
          <Link to="/settings/feedback" className="text-caption text-primary-ink underline-offset-2 hover:underline">
            Cấu hình tiêu chí & form →
          </Link>
        )}
      </div>
      {links.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : links.error ? (
        <p className="text-caption text-danger">{links.error.message}</p>
      ) : links.data.length === 0 ? (
        <p className="text-body text-ink-2">
          Chưa có link form. Người quản lý danh mục cần tạo form và lưu link ở Cấu hình › Feedback.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {links.data.map((l) => (
            <li key={l.source} className="flex flex-wrap items-center gap-2">
              <span className="w-56 text-caption text-ink-3">{LABEL[l.source]}</span>
              <code className="min-w-0 flex-1 truncate rounded bg-sheet-2 px-2 py-1 text-mono text-ink-2">{l.url}</code>
              <Button size="icon" variant="ghost" onClick={() => void copy(l.url)} aria-label="Sao chép link">
                <Copy aria-hidden />
              </Button>
              <Button size="icon" variant="ghost" asChild>
                <a href={l.url} target="_blank" rel="noreferrer" aria-label="Mở form">
                  <ExternalLink aria-hidden />
                </a>
              </Button>
              {!l.prefilled && (
                <span className="basis-full text-caption text-gold-ink">
                  Form này không điền sẵn mã tour: khách tự nhập {tourCode}.
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
