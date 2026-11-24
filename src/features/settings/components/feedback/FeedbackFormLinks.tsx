import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FeedbackSource } from '@/features/quotes/services/quotation-feedback.api';
import { formatDateTime } from '@/lib/format';
import { useRemoveFeedbackForm, useSaveFeedbackForm } from '../../hooks/use-feedback-settings';
import type { FeedbackForm } from '../../services/feedback-settings.api';

const SOURCES: { source: FeedbackSource; label: string; hint: string; formPh: string; prefillPh: string }[] = [
  {
    source: 'GOOGLE_FORM',
    label: 'Google Form',
    hint: 'Khách quốc tế. Chạy script ở mục 3 rồi dán 2 link trong Execution log vào đây.',
    formPh: 'https://docs.google.com/forms/d/e/…/viewform',
    prefillPh: 'https://docs.google.com/forms/d/e/…/viewform?usp=pp_url&entry.123=MATOUR',
  },
  {
    source: 'WENJUANXING',
    label: '问卷星',
    hint: 'Khách Trung Quốc (Google bị chặn). Nếu 问卷星 không truyền được mã tour qua link, bỏ trống ô link điền sẵn.',
    formPh: 'https://www.wjx.cn/vm/….aspx',
    prefillPh: 'Bỏ trống nếu không truyền được mã tour qua link',
  },
];

const isHttp = (v: string) => /^https?:\/\//i.test(v.trim());

function SourceCard({ source, label, hint, formPh, prefillPh, form, canEdit }: (typeof SOURCES)[number] & { form?: FeedbackForm; canEdit: boolean }) {
  const [formUrl, setFormUrl] = useState('');
  const [prefillUrl, setPrefillUrl] = useState('');
  const save = useSaveFeedbackForm();
  const remove = useRemoveFeedbackForm();

  useEffect(() => {
    setFormUrl(form?.formUrl ?? '');
    setPrefillUrl(form?.prefillUrl ?? '');
  }, [form]);

  const formError = formUrl && !isHttp(formUrl) ? 'Link phải bắt đầu bằng http:// hoặc https://' : null;
  const prefillError = !prefillUrl
    ? null
    : !isHttp(prefillUrl)
      ? 'Link phải bắt đầu bằng http:// hoặc https://'
      : !prefillUrl.includes('MATOUR')
        ? 'Link điền sẵn phải có chữ MATOUR ở chỗ mã tour'
        : null;
  const dirty = formUrl !== (form?.formUrl ?? '') || prefillUrl !== (form?.prefillUrl ?? '');

  return (
    <section className="flex flex-col gap-3 rounded-md border border-rule p-4" aria-label={`Link ${label}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-body font-semibold text-ink">{label}</h3>
        <span className="text-caption text-ink-3">
          {form ? `Cập nhật ${formatDateTime(form.updatedAt)}` : 'Chưa có link'}
        </span>
      </div>
      <p className="text-caption text-ink-3">{hint}</p>
      <div className="grid gap-1.5">
        <Label htmlFor={`form-url-${source}`}>Link form</Label>
        <Input
          id={`form-url-${source}`}
          value={formUrl}
          disabled={!canEdit}
          onChange={(e) => setFormUrl(e.target.value)}
          placeholder={formPh}
          aria-invalid={!!formError}
        />
        {formError && <p className="text-caption text-danger">{formError}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`prefill-url-${source}`}>Link điền sẵn mã tour (có chữ MATOUR)</Label>
        <Input
          id={`prefill-url-${source}`}
          value={prefillUrl}
          disabled={!canEdit}
          onChange={(e) => setPrefillUrl(e.target.value)}
          placeholder={prefillPh}
          aria-invalid={!!prefillError}
        />
        {prefillError && <p className="text-caption text-danger">{prefillError}</p>}
      </div>
      {canEdit && (
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={!dirty || !formUrl || !!formError || !!prefillError || save.isPending}
            onClick={() =>
              save.mutate({ source, input: { formUrl: formUrl.trim(), prefillUrl: prefillUrl.trim() || null } })
            }
          >
            Lưu link
          </Button>
          {form && (
            <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate(source)}>
              Gỡ link
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

/** Link hai form dùng chung mọi tour. Trang Feedback của báo giá và QR trên PDF HDV (UC-D05) lấy link từ đây. */
export function FeedbackFormLinks({ forms, canEdit }: { forms: FeedbackForm[]; canEdit: boolean }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {SOURCES.map((s) => (
        <SourceCard key={s.source} {...s} form={forms.find((f) => f.source === s.source)} canEdit={canEdit} />
      ))}
    </div>
  );
}
