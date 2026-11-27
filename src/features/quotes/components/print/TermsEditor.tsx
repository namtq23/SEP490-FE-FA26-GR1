import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApiQuotation } from '../../hooks/use-api-quotation';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { PrintLanguage } from '../../services/quotation.types';
import { PRINT_LANGUAGES } from '../../utils/print-labels';
import {
  defaultTerms,
  termDraft,
  termsPayload,
  TERM_TYPES,
  type TermDraft,
  type TermType,
} from '../../utils/quote-terms';
import { WorkspaceForm } from '../api-view/WorkspaceForm';

type Texts = Record<TermType, string>;
const toTexts = (d: TermDraft) =>
  Object.fromEntries(TERM_TYPES.map(({ type }) => [type, d[type].join('\n')])) as Texts;
const toDraft = (t: Texts) =>
  Object.fromEntries(TERM_TYPES.map(({ type }) => [type, t[type].split('\n')])) as TermDraft;

/**
 * #176 — Sale soạn "Bao gồm / Không bao gồm / Thanh toán / Huỷ / Trẻ em / Quà tặng / Ghi chú" cho bản gửi khách,
 * riêng từng ngôn ngữ in. Mỗi dòng một ý. Lưu bằng PUT /quotations/:id/terms (giữ nguyên ngôn ngữ khác).
 */
export function TermsEditor({
  quoteId,
  detail,
  lang: initialLang,
  close,
}: {
  quoteId: string;
  detail: BackendQuotationDetail;
  lang: PrintLanguage;
  close: () => void;
}) {
  const mutation = useApiQuotation(quoteId);
  const [lang, setLang] = useState<PrintLanguage>(initialLang);
  const [texts, setTexts] = useState<Texts>(() => toTexts(termDraft(detail, initialLang)));
  const switchLang = (next: PrintLanguage) => {
    setLang(next);
    setTexts(toTexts(termDraft(detail, next)));
  };
  return (
    <WorkspaceForm
      title="Điều kiện & ghi chú gửi khách"
      description="Mỗi dòng là một ý trên bản in. Nội dung lưu riêng cho từng ngôn ngữ in; dòng hiệu lực báo giá luôn tự sinh."
      submitLabel="Lưu điều kiện"
      pending={mutation.isPending}
      error={mutation.error}
      close={() => !mutation.isPending && close()}
      submit={(event) => {
        event.preventDefault();
        mutation.mutate(
          { kind: 'terms', terms: termsPayload(detail, lang, toDraft(texts)) },
          { onSuccess: close },
        );
      }}
    >
      <div className="col-span-full flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Ngôn ngữ in" className="flex gap-1">
          {PRINT_LANGUAGES.map((l) => (
            <Button
              key={l.value}
              type="button"
              size="sm"
              variant={l.value === lang ? 'default' : 'outline'}
              aria-pressed={l.value === lang}
              onClick={() => switchLang(l.value)}
            >
              {l.label}
            </Button>
          ))}
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={() => setTexts(toTexts(defaultTerms(lang)))}>
          <RotateCcw aria-hidden /> Về nội dung mặc định
        </Button>
      </div>
      {TERM_TYPES.map(({ type, label, hint }) => (
        <label key={type} className="col-span-full flex flex-col gap-1">
          <span className="text-caption font-semibold text-ink-2">{label}</span>
          <textarea
            name={type}
            rows={Math.min(6, Math.max(2, texts[type].split('\n').length + 1))}
            value={texts[type]}
            placeholder={hint}
            onChange={(e) => setTexts((t) => ({ ...t, [type]: e.target.value }))}
          />
          <span className="text-caption text-ink-3">{hint}</span>
        </label>
      ))}
    </WorkspaceForm>
  );
}
