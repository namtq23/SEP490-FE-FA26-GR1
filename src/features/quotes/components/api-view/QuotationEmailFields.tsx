import { useEffect, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useEmailPreview } from '../../hooks/use-quotation-email';
import type { EmailLanguage } from '../../services/quotation-email.api';
import type { EmailDraft } from '../../utils/email-draft';

/**
 * UC-Q09: phần nhập email trong hộp gửi — người nhận (điền sẵn email đối tác), CC, ngôn ngữ, lời nhắn,
 * xem trước. Dùng chung cho lần gửi đầu (hộp kiểm tra trước khi gửi) và gửi lại.
 */
export function QuotationEmailFields({
  quotationId,
  draft,
  onChange,
  disabled = false,
}: {
  quotationId: string;
  draft: EmailDraft;
  onChange: (draft: EmailDraft) => void;
  disabled?: boolean;
}) {
  const preview = useEmailPreview(quotationId, draft.language);
  const [showPreview, setShowPreview] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const partnerEmail = preview.data?.to ?? null;

  // Điền sẵn email đối tác một lần; Sale sửa tay thì không ghi đè.
  useEffect(() => {
    if (prefilled || !preview.data) return;
    setPrefilled(true);
    if (!draft.to && partnerEmail) onChange({ ...draft, to: partnerEmail });
  }, [prefilled, preview.data, partnerEmail, draft, onChange]);

  const set = (patch: Partial<EmailDraft>) => onChange({ ...draft, ...patch });
  const id = (name: string) => `quotation-email-${name}`;

  return (
    <div className="flex flex-col gap-3 rounded border border-rule bg-sheet-2/40 p-3">
      {preview.data && !preview.data.smtpConfigured && (
        <Banner
          variant="warning"
          title="Máy chủ chưa cấu hình gửi email (SMTP)"
          detail="Gửi email sẽ bị từ chối. Tắt mục này để chỉ đánh dấu đã gửi."
        />
      )}
      {preview.data && !partnerEmail && (
        <p className="text-caption text-ink-3">
          {preview.data.partnerName} chưa có email trong danh bạ đối tác — nhập email người nhận.
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id('to')}>Gửi đến</Label>
        <Input
          id={id('to')}
          type="email"
          value={draft.to}
          disabled={disabled}
          placeholder="email@doitac.com"
          onChange={(e) => set({ to: e.target.value })}
        />
        {preview.data?.contactName && partnerEmail === draft.to.trim() && (
          <span className="text-caption text-ink-3">
            {preview.data.contactName} · {preview.data.partnerName}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id('cc')}>CC (không bắt buộc)</Label>
        <Input
          id={id('cc')}
          value={draft.cc}
          disabled={disabled}
          placeholder="a@doitac.com, b@doitac.com"
          onChange={(e) => set({ cc: e.target.value })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Ngôn ngữ email</span>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={draft.language}
          disabled={disabled}
          onValueChange={(v) => v && set({ language: v as EmailLanguage })}
          aria-label="Ngôn ngữ email"
        >
          <ToggleGroupItem value="vi" className="px-3">
            Tiếng Việt
          </ToggleGroupItem>
          <ToggleGroupItem value="en" className="px-3">
            English
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id('message')}>Lời nhắn (không bắt buộc)</Label>
        <Textarea
          id={id('message')}
          value={draft.message}
          maxLength={2000}
          disabled={disabled}
          placeholder="Chèn dưới lời chào, trước phần tóm tắt báo giá."
          onChange={(e) => set({ message: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 truncate text-caption text-ink-2">
            {preview.data ? `Tiêu đề: ${preview.data.subject}` : 'Đang dựng email…'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!preview.data}
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? 'Ẩn xem trước' : 'Xem trước email'}
          </Button>
        </div>
        {preview.isError && (
          <p role="alert" className="text-caption text-danger">
            Không tải được bản xem trước: {preview.error.message}
          </p>
        )}
        {showPreview &&
          (preview.data ? (
            <iframe
              title="Xem trước email báo giá"
              sandbox=""
              srcDoc={preview.data.html}
              className="bg-white h-80 w-full rounded border border-rule"
            />
          ) : (
            <Skeleton className="h-80" />
          ))}
      </div>
    </div>
  );
}
