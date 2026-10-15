import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { QuotationHeaderInput } from '../../services/quotation.types';
import { daysWithItemsBeyond } from '../../utils/draft-ops';
import {
  parseHeaderField,
  quoteHeaderSchema,
  segmentDefaultMarkup,
  type QuoteHeaderField,
  type QuoteHeaderFormOutput,
  type QuoteHeaderFormValues,
} from '../../utils/quote-form-schema';

export interface HeaderFormOptions {
  mode: 'create' | 'edit';
  initial: QuoteHeaderFormValues;
  segments: MarketSegment[];
  /** Ngày của các dòng hiện có (edit) — đổi phân khúc/ngày đi phải hỏi, không giảm số ngày làm mất dòng. */
  itemDays?: number[];
  /** Edit: áp ngay giá trị hợp lệ (tính lại tức thì, tự lưu 2 giây). */
  onLiveChange?: (patch: Partial<QuotationHeaderInput>) => void;
}

export interface PendingChange {
  field: 'segmentId' | 'departureDate';
  value: string;
  previous: string;
}

const markupText = (n: number) => String(n).replace('.', ',');

/**
 * Logic form thông tin đoàn: zod + react-hook-form, áp ngay trường hợp lệ (edit), phân khúc đặt markup
 * mặc định (giữa khoảng), đổi phân khúc/ngày đi khi đã có dòng → hỏi xác nhận (dòng giữ snapshot và bị gắn cờ).
 */
export function useHeaderForm({ mode, initial, segments, itemDays = [], onLiveChange }: HeaderFormOptions) {
  const form = useForm<QuoteHeaderFormValues, unknown, QuoteHeaderFormOutput>({
    resolver: zodResolver(quoteHeaderSchema),
    defaultValues: initial,
    mode: 'onTouched',
    // Focus trường lỗi đầu tiên theo thứ tự trên màn (RHF mặc định theo thứ tự đăng ký).
    shouldFocusError: false,
  });
  const [pending, setPending] = useState<PendingChange | null>(null);
  const appliedDate = useRef(initial.departureDate);
  const hasItems = mode === 'edit' && itemDays.length > 0;

  const live = <K extends QuoteHeaderField>(name: K, value: QuoteHeaderFormValues[K]) => {
    if (mode !== 'edit' || !onLiveChange) return;
    const parsed = parseHeaderField(name, value);
    if (parsed === undefined) return;
    if (name === 'partnerCountry') onLiveChange({ partnerCountry: (parsed as string) || undefined });
    else onLiveChange({ [name]: parsed } as Partial<QuotationHeaderInput>);
  };

  const applySegment = (segmentId: string) => {
    form.setValue('segmentId', segmentId, { shouldDirty: true, shouldValidate: true });
    const segment = segments.find((s) => s.id === segmentId);
    if (!segment) return;
    const markup = segmentDefaultMarkup(segment);
    form.setValue('markupPct', markupText(markup), { shouldDirty: true, shouldValidate: true });
    if (mode === 'edit') onLiveChange?.({ segmentId, markupPct: markup });
  };

  const requestSegment = (segmentId: string) => {
    if (segmentId === form.getValues('segmentId')) return;
    if (hasItems) setPending({ field: 'segmentId', value: segmentId, previous: form.getValues('segmentId') });
    else applySegment(segmentId);
  };

  /** Ngày đi: hỏi khi rời ô (gõ tay từng chữ số không bật hộp thoại liên tục). */
  const commitDate = () => {
    const value = form.getValues('departureDate');
    if (
      mode !== 'edit' ||
      value === appliedDate.current ||
      parseHeaderField('departureDate', value) === undefined
    )
      return;
    if (hasItems) setPending({ field: 'departureDate', value, previous: appliedDate.current });
    else {
      appliedDate.current = value;
      live('departureDate', value);
    }
  };

  const changeDays = (text: string) => {
    const days = parseHeaderField('days', text);
    if (days === undefined) return;
    const beyond = daysWithItemsBeyond(
      itemDays.map((dayNo) => ({ dayNo })),
      days,
    );
    if (mode === 'edit' && beyond.length) {
      form.setError('days', {
        message: `Ngày ${beyond.join(', ')} còn dịch vụ — chuyển hoặc xoá dòng trước`,
      });
      return;
    }
    const nights = parseHeaderField('nights', form.getValues('nights'));
    if (nights === undefined || nights >= days || nights === days - 2 || nights === days) {
      form.setValue('nights', String(Math.max(0, days - 1)), { shouldValidate: true });
      if (mode === 'edit') onLiveChange?.({ days, nights: Math.max(0, days - 1) });
      return;
    }
    live('days', text);
  };

  const confirmPending = () => {
    if (!pending) return;
    if (pending.field === 'segmentId') applySegment(pending.value);
    else {
      appliedDate.current = pending.value;
      live('departureDate', pending.value);
    }
    setPending(null);
  };

  const cancelPending = () => {
    if (pending?.field === 'departureDate') form.setValue('departureDate', pending.previous);
    setPending(null);
  };

  return { form, live, requestSegment, commitDate, changeDays, pending, confirmPending, cancelPending };
}

export type HeaderFormApi = ReturnType<typeof useHeaderForm>;
