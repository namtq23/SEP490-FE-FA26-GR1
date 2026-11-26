import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useQuotationEmails, useSendQuotationEmail } from '../../hooks/use-quotation-email';
import { emailDraftError, emptyEmailDraft, toEmailInput, type EmailDraft } from '../../utils/email-draft';
import { QuotationEmailFields } from './QuotationEmailFields';

const when = (iso: string) => new Date(iso).toLocaleString('vi-VN');

/** Lịch sử gửi email của báo giá (UC-Q09), mới nhất trước. */
function EmailHistory({ quotationId }: { quotationId: string }) {
  const history = useQuotationEmails(quotationId);
  if (history.isPending) return <p className="text-caption text-ink-3">Đang tải lịch sử gửi…</p>;
  if (history.isError)
    return (
      <p role="alert" className="text-caption text-danger">
        Không tải được lịch sử gửi: {history.error.message}
      </p>
    );
  if (!history.data.length)
    return <p className="text-caption text-ink-3">Chưa gửi email nào cho báo giá này.</p>;
  return (
    <ul className="flex flex-col gap-1.5 text-caption">
      {history.data.map((log) => (
        <li key={log.id} className="rounded border border-rule px-3 py-2">
          <span className="font-semibold">{log.toEmail}</span>
          {log.ccEmails.length > 0 && <span className="text-ink-3"> · CC {log.ccEmails.join(', ')}</span>}
          <span className="block text-ink-3">
            {log.sentByName} · {when(log.sentAt)} · {log.language === 'en' ? 'English' : 'Tiếng Việt'}
            {log.markedSent ? ' · lần gửi đầu' : ' · gửi lại'}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** UC-Q09: gửi lại email cho báo giá đã gửi (không đổi trạng thái) và xem lịch sử gửi. */
export function ApiEmailDialog({ quotationId, onClose }: { quotationId: string; onClose: () => void }) {
  const email = useSendQuotationEmail(quotationId);
  const [draft, setDraft] = useState<EmailDraft>(emptyEmailDraft);
  const draftError = emailDraftError(draft);
  return (
    <Dialog open onOpenChange={(open) => !open && !email.isPending && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-section text-ink">Gửi email báo giá</DialogTitle>
          {/* Giữ cho trình đọc màn hình, không hiện ra (bỏ chữ xám thừa). */}
          <DialogDescription className="sr-only">
            Gửi lại bản gửi khách đã chốt của phiên bản này. Trạng thái báo giá không đổi.
          </DialogDescription>
        </DialogHeader>
        <QuotationEmailFields
          quotationId={quotationId}
          draft={draft}
          onChange={setDraft}
          disabled={email.isPending}
        />
        <section className="flex flex-col gap-1.5">
          <h3 className="text-caption font-semibold text-ink-2">Đã gửi</h3>
          <EmailHistory quotationId={quotationId} />
        </section>
        {email.error && (
          <p role="alert" className="text-caption text-danger">
            {email.error.message}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={email.isPending}>
            Đóng
          </Button>
          <Button
            disabled={email.isPending || !!draftError}
            title={draftError ?? undefined}
            onClick={() => email.mutate(toEmailInput(draft), { onSuccess: onClose })}
          >
            {email.isPending ? 'Đang gửi…' : 'Gửi email'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
