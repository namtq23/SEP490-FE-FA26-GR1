import { ChevronRight, CircleCheck, TriangleAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useSendCheck } from '../../hooks/use-send-check';
import { useEmailPreview, useSendQuotationEmail } from '../../hooks/use-quotation-email';
import type { SendCheckIssue } from '../../services/quotation-send-check.api';
import { MARGIN_CODES } from './send-check-jump';
import { QuotationEmailFields } from './QuotationEmailFields';
import { emailDraftError, emptyEmailDraft, toEmailInput, type EmailDraft } from '../../utils/email-draft';

/** Mục có đích để cuộn tới: một dòng, một ngày, hoặc khối tổng tiền (lãi/vốn). */
const canJump = (i: SendCheckIssue) => !!i.itemId || !!i.dayNumber || MARGIN_CODES.has(i.code);
const num = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

function detailOf(issue: SendCheckIssue, currency: string): string | undefined {
  if (issue.itemName) return `${issue.dayNumber ? `Ngày ${issue.dayNumber} · ` : ''}${issue.itemName}`;
  const gap = issue.data?.gapPerPerson;
  if (issue.code === 'BELOW_MARGIN_FLOOR' && gap) return `Cần +${num(gap)} ${currency}/khách để đạt sàn`;
  return undefined;
}

function IssueList({
  title,
  issues,
  tone,
  currency,
  onJump,
}: {
  title: string;
  issues: SendCheckIssue[];
  tone: 'danger' | 'warning';
  currency: string;
  onJump: (issue: SendCheckIssue) => void;
}) {
  if (!issues.length) return null;
  const Icon = tone === 'danger' ? X : TriangleAlert;
  return (
    <section className="flex flex-col gap-1.5">
      <h3
        className={`font-sans text-caption font-semibold ${tone === 'danger' ? 'text-danger' : 'text-ink-2'}`}
      >
        {title} ({issues.length})
      </h3>
      <ul className="flex flex-col gap-1">
        {issues.map((issue, i) => {
          const detail = detailOf(issue, currency);
          const body = (
            <>
              <Icon aria-hidden className="banner__icon mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 flex-1">
                <span className="block text-caption font-semibold">{issue.message}</span>
                {detail && <span className="block truncate text-caption">{detail}</span>}
              </span>
            </>
          );
          return (
            <li key={`${issue.code}-${issue.itemId ?? issue.dayNumber ?? i}`}>
              {canJump(issue) ? (
                <button
                  type="button"
                  className="banner w-full text-left hover:brightness-[0.98]"
                  data-variant={tone}
                  data-compact=""
                  onClick={() => onJump(issue)}
                >
                  {body}
                  <ChevronRight aria-hidden className="size-4 shrink-0 self-center" />
                </button>
              ) : (
                <div className="banner" data-variant={tone} data-compact="">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * UC-Q03 "Kiểm tra trước khi gửi": thay hộp xác nhận gửi. Còn mục chặn thì khoá nút gửi; chỉ còn
 * cảnh báo thì cho gửi. Bấm một mục → đóng hộp, cuộn tới dòng/ngày gây ra.
 * UC-Q09: bật "Gửi email cho đối tác" để hệ thống gửi email và chuyển Đã gửi cùng lúc (lỗi email thì không đổi gì).
 */
export function ApiSendCheckDialog({
  mode = 'send',
  quotationId,
  currency,
  pending,
  error,
  onClose,
  onSend,
  onJump,
}: {
  /** 'approval' = kiểm tra trước khi gửi duyệt: bỏ mục chặn "cần duyệt", không gửi email, nút "Gửi duyệt". */
  mode?: 'send' | 'approval';
  quotationId: string;
  currency: string;
  pending: boolean;
  error: Error | null;
  onClose: () => void;
  onSend: () => void;
  onJump: (issue: SendCheckIssue) => void;
}) {
  const check = useSendCheck(quotationId, true);
  const { refetch } = check;
  const preview = useEmailPreview(quotationId, 'vi');
  const email = useSendQuotationEmail(quotationId);
  const [draft, setDraft] = useState<EmailDraft>(emptyEmailDraft);
  // Mặc định bật khi đối tác có email và máy chủ đã cấu hình SMTP; Sale tự tắt/bật được.
  const [emailChoice, setEmailChoice] = useState<boolean | null>(null);
  const emailOn = emailChoice ?? (!!preview.data?.to && !!preview.data.smtpConfigured);
  const busy = pending || email.isPending;
  const useEmail = mode !== 'approval' && emailOn;
  const draftError = emailOn ? emailDraftError(draft) : null;
  // Gửi thật vẫn bị BE chặn (dữ liệu đổi giữa lúc kiểm tra và lúc gửi) → kiểm tra lại để hiện lý do mới.
  useEffect(() => {
    if (error) void refetch();
  }, [error, refetch]);
  const forApproval = mode === 'approval';
  const data =
    check.data && forApproval
      ? (() => {
          const blockers = check.data.blockers.filter((b) => b.code !== 'APPROVAL_REQUIRED');
          return { ...check.data, blockers, canSend: blockers.length === 0 };
        })()
      : check.data;
  const ready = !!data && !check.isFetching;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-section text-ink">
            {forApproval ? 'Kiểm tra trước khi gửi duyệt' : 'Kiểm tra trước khi gửi'}
          </DialogTitle>
          <DialogDescription>
            {forApproval ? (
              'Trưởng BP Thị trường sẽ nhận thông báo để duyệt. Trong lúc chờ, báo giá bị khoá sửa; sau khi được duyệt bạn gửi khách như thường.'
            ) : (
              <>
                Gửi sẽ lưu bản gửi khách và khoá chỉnh sửa phiên bản này. Bật &ldquo;Gửi email cho đối
                tác&rdquo; để hệ thống gửi email luôn; tắt nếu bạn đã gửi ngoài hệ thống.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {check.isError ? (
          <Banner variant="danger" title="Không tải được kết quả kiểm tra" detail={check.error.message} />
        ) : !data ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Đang kiểm tra">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        ) : (
          <div className="flex flex-col gap-3" aria-busy={check.isFetching}>
            <IssueList
              title="Chặn gửi"
              issues={data.blockers}
              tone="danger"
              currency={currency}
              onJump={onJump}
            />
            <IssueList
              title="Cảnh báo"
              issues={data.warnings}
              tone="warning"
              currency={currency}
              onJump={onJump}
            />
            {data.passes.length > 0 && (
              <ul className="flex flex-col gap-1 text-caption text-ink-2">
                {data.passes.map((p) => (
                  <li key={p.code} className="flex items-center gap-1.5">
                    <CircleCheck aria-hidden className="size-3.5 shrink-0 text-success" /> {p.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!forApproval && (
          <div className="flex items-center gap-2">
            <Checkbox
              id="send-check-email"
              checked={emailOn}
              disabled={busy}
              onCheckedChange={(v) => {
                setEmailChoice(v === true);
                email.reset();
              }}
            />
            <Label htmlFor="send-check-email">Gửi email cho đối tác</Label>
          </div>
        )}
        {!forApproval && emailOn && (
          <QuotationEmailFields quotationId={quotationId} draft={draft} onChange={setDraft} disabled={busy} />
        )}

        {(useEmail ? email.error : error) && (
          <p role="alert" className="text-caption text-danger">
            {(useEmail ? email.error : error)?.message}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Để sau
          </Button>
          <Button
            disabled={!ready || !data.canSend || busy || (useEmail && !!draftError)}
            title={(useEmail && draftError) || undefined}
            onClick={() => (useEmail ? email.mutate(toEmailInput(draft), { onSuccess: onClose }) : onSend())}
          >
            {busy ? 'Đang gửi…' : forApproval ? 'Gửi duyệt' : emailOn ? 'Gửi email' : 'Đánh dấu đã gửi'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
