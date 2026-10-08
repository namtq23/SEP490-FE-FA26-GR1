import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { DatePicker } from '@/components/common/DatePicker';
import { FormField } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useApproveShared, useRejectShared } from '../../hooks/use-rules';
import { SHARED_REJECT_LABELS, type SharedRejectCategory, type SharedRule } from '../../services/rule.types';

const CATEGORIES = Object.keys(SHARED_REJECT_LABELS) as SharedRejectCategory[];

/** Tổng quản quyết định đề xuất Chờ duyệt: Duyệt (hiệu lực từ–đến, ghi chú) hoặc Từ chối (nhóm lý do + ghi chú bắt buộc). */
export function DecisionPanel({ rule }: { rule: SharedRule }) {
  const approve = useApproveShared();
  const reject = useRejectShared();
  const [from, setFrom] = useState(rule.validFrom);
  const [to, setTo] = useState(rule.validTo);
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<SharedRejectCategory | ''>('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pending = approve.isPending || reject.isPending;

  const onApprove = () => {
    const e: Record<string, string> = {};
    if (!from) e.from = 'Chọn ngày bắt đầu';
    if (!to) e.to = 'Chọn ngày kết thúc';
    else if (from && to < from) e.to = 'Ngày kết thúc phải sau ngày bắt đầu';
    setErrors(e);
    if (!Object.keys(e).length)
      approve.mutate({ id: rule.id, input: { validFrom: from, validTo: to, note } });
  };
  const onReject = () => {
    const e: Record<string, string> = {};
    if (!category) e.category = 'Chọn nhóm lý do';
    if (!reason.trim()) e.reason = 'Nhập lý do từ chối (bắt buộc khi từ chối)';
    setErrors(e);
    if (!Object.keys(e).length && category) reject.mutate({ id: rule.id, input: { category, note: reason } });
  };
  const err = (key: string) =>
    errors[key] && (
      <p id={`decision-${key}-error`} className="inline-flex items-center gap-1 text-caption text-danger">
        <CircleAlert aria-hidden className="size-3.5" /> {errors[key]}
      </p>
    );

  return (
    <section
      aria-label="Quyết định của Tổng quản"
      className="grid gap-4 border-t border-rule-strong bg-sheet-2 px-6 py-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField labelStyle="caps" id="decision-from" label="Hiệu lực từ" required error={errors.from}>
          <DatePicker
            id="decision-from"
            value={from}
            onChange={setFrom}
            invalid={!!errors.from}
            describedBy={errors.from ? 'decision-from-error' : undefined}
            className="w-full"
          />
        </FormField>
        <FormField labelStyle="caps" id="decision-to" label="Đến" required error={errors.to}>
          <DatePicker
            id="decision-to"
            value={to}
            min={from || undefined}
            onChange={setTo}
            invalid={!!errors.to}
            describedBy={errors.to ? 'decision-to-error' : undefined}
            className="w-full"
          />
        </FormField>
        <FormField labelStyle="caps" id="decision-note" label="Ghi chú duyệt">
          <Input
            id="decision-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tuỳ chọn"
          />
        </FormField>
      </div>
      <div className="grid gap-3 sm:grid-cols-[240px_1fr]">
        <div className="grid content-start gap-1.5">
          <label htmlFor="decision-category" className="text-label text-ink-3 uppercase">
            Lý do từ chối
          </label>
          <Select value={category || undefined} onValueChange={(v) => setCategory(v as SharedRejectCategory)}>
            <SelectTrigger
              id="decision-category"
              className="w-full bg-sheet"
              aria-invalid={!!errors.category}
            >
              <SelectValue placeholder="Chọn nhóm lý do" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {SHARED_REJECT_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {err('category')}
        </div>
        <div className="grid content-start gap-1.5">
          <label htmlFor="decision-reason" className="text-label text-ink-3 uppercase">
            Ghi chú lý do{' '}
            <span className="font-normal tracking-normal normal-case">(bắt buộc khi từ chối)</span>
          </label>
          <Textarea
            id="decision-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Vd trùng phụ thu mặc định +20% của mùa Cao điểm Noel–Tết 2027"
            aria-invalid={!!errors.reason}
            aria-describedby={errors.reason ? 'decision-reason-error' : undefined}
            className="bg-sheet"
          />
          {err('reason')}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          className="border-danger text-danger hover:bg-danger-wash"
          onClick={onReject}
          disabled={pending}
        >
          Từ chối
        </Button>
        <Button onClick={onApprove} disabled={pending}>
          Duyệt
        </Button>
      </div>
    </section>
  );
}
