import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Banner } from '@/components/common/Banner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { PartnerPicker } from '@/features/partners/components/PartnerPicker';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { onDatePaste } from '@/lib/date-paste';
import { useTourRequestMutation } from '../hooks/use-tour-requests';
import type { TourRequest } from '../services/tour-requests.types';
import type { ConfidenceField, ParseResult } from '../services/tour-request-ai.types';
import { fieldHint } from '../utils/tour-request-ai';
import {
  datesError,
  guestError,
  initialValues,
  MAX_GUESTS_PER_TYPE,
  sanitizeGuests,
  toInput,
  type TourRequestFormValues,
} from '../utils/tour-request-form';
import { TourRequestError } from './TourRequestError';
import { TourRequestTripFields } from './TourRequestTripFields';
import { RequestItineraryFields } from './RequestItineraryFields';
import { HintedField } from './HintedField';
import s from './TourRequestUi.module.css';

const HINT_FIELDS: ConfidenceField[] = [
  'partner',
  'dates',
  'guests',
  'destinations',
  'hotelStars',
  'budget',
  'market',
];

export function TourRequestFormDialog({
  request,
  source,
  close,
}: {
  request?: TourRequest;
  /** Bản nháp từ "Dán yêu cầu đối tác" — điền sẵn form, saler xem lại rồi mới lưu. */
  source?: { text: string; parsed: ParseResult };
  close: () => void;
}) {
  const navigate = useNavigate();
  const save = useTourRequestMutation(request?.id);
  const parsed = source?.parsed;
  const [partnerAgentId, setPartnerAgentId] = useState(
    request?.partnerAgentId ?? parsed?.draft.partnerAgentId ?? undefined,
  );
  const [values, setValues] = useState<TourRequestFormValues>(() => initialValues(request, parsed));
  const set = (patch: Partial<TourRequestFormValues>) => setValues((old) => ({ ...old, ...patch }));
  const hints = Object.fromEntries(HINT_FIELDS.map((f) => [f, fieldHint(parsed?.extraction, f)]));
  const areaNames = Object.fromEntries([
    ...(request?.areas ?? []).map((a) => [a.id, a.name]),
    ...(parsed?.mapped.areas ?? []).flatMap((a) =>
      a.administrativeAreaId ? [[a.administrativeAreaId, a.name]] : [],
    ),
  ]);
  const areas = useAreas();
  /** Tên các tỉnh đã chọn cho yêu cầu — lựa chọn tỉnh từng ngày trong lịch trình khách gửi. */
  const provinceNames = values.areaIds.map(
    (id) => areas.data?.find((a) => Number(a.id) === id)?.name ?? areaNames[id] ?? `#${id}`,
  );
  // Lỗi số khách chỉ hiện khi đã chạm ô khách hoặc bấm lưu; bản nháp AI thì hiện ngay để saler thấy cần nhập.
  const [guestTouched, setGuestTouched] = useState(!!parsed);
  const [submitted, setSubmitted] = useState(false);
  const guests = guestError(values);
  const shownGuests = guestTouched || submitted ? guests : undefined;
  const dates = datesError(values);
  const pastStart = !!values.startDate && values.startDate < new Date().toISOString().slice(0, 10);
  const candidates = parsed?.mapped.partnerCandidates ?? [];
  const field = (key: keyof TourRequestFormValues, label: string, hint?: ConfidenceField, type = 'text') => (
    <HintedField label={label} hint={hint ? hints[hint] : undefined}>
      <Input
        aria-label={label}
        type={type}
        min={type === 'number' ? 0 : undefined}
        max={type === 'number' ? MAX_GUESTS_PER_TYPE : undefined}
        value={values[key] as string}
        onChange={(e) => {
          if (type === 'number') setGuestTouched(true);
          set({ [key]: type === 'number' ? sanitizeGuests(e.target.value) : e.target.value });
        }}
        onPaste={type === 'date' ? onDatePaste((date) => set({ [key]: date })) : undefined}
      />
      {key === 'startDate' && pastStart && (
        <span role="note" className={s.lowTag}>
          Ngày khởi hành dự kiến đã qua — chỉ dùng khi nhập lại yêu cầu cũ.
        </span>
      )}
    </HintedField>
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
    >
      <DialogContent className={s.dialog} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>
            {request ? `Sửa yêu cầu ${request.requestCode}` : 'Ghi nhận yêu cầu tour'}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {parsed
              ? 'Trợ lý đã điền sẵn từ văn bản đối tác. Ô tô vàng cần kiểm lại; rê chuột để xem đoạn trích nguồn.'
              : 'Ghi lại yêu cầu đối tác gửi để lập tour và báo giá đúng số khách, ngày khởi hành.'}
          </DialogDescription>
        </DialogHeader>
        {parsed && (parsed.warnings.length > 0 || parsed.extraction.missing.length > 0) && (
          <Banner
            variant="warning"
            title="Cần xem lại"
            detail={[
              ...parsed.warnings,
              ...parsed.extraction.missing.map((m) => `Văn bản chưa nêu: ${m}.`),
            ].join(' ')}
          />
        )}
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (!partnerAgentId || guests || dates) return;
            save.mutate(
              { kind: 'save', input: toInput(values, partnerAgentId, source, request?.extraction) },
              {
                onSuccess: (result) => {
                  if (!result) return;
                  toast.success(request ? 'Đã cập nhật yêu cầu tour' : 'Đã ghi nhận yêu cầu tour');
                  close();
                  if (!request)
                    void navigate(`/tour-requests/${result.id}${parsed ? '#ai-suggestions' : ''}`);
                },
              },
            );
          }}
        >
          <fieldset disabled={save.isPending} className={`${s.fieldset} ${s.form}`}>
            <div className={s.grid}>
              <HintedField label="Đối tác gửi *" hint={hints.partner} as="div">
                <PartnerPicker
                  id="tour-request-partner"
                  value={partnerAgentId}
                  onChange={(partner) => setPartnerAgentId(partner?.id)}
                  disabled={save.isPending}
                  invalid={!partnerAgentId}
                />
                {candidates.length > 1 && (
                  <div className={s.chips} aria-label="Đối tác gần giống">
                    {candidates.map((c) => (
                      <Button
                        key={c.id}
                        type="button"
                        size="sm"
                        variant={partnerAgentId === c.id ? 'default' : 'outline'}
                        onClick={() => setPartnerAgentId(c.id)}
                      >
                        {c.code} · {c.name}
                      </Button>
                    ))}
                  </div>
                )}
              </HintedField>
              {field('startDate', 'Ngày khởi hành dự kiến', 'dates', 'date')}
              {field('adultCount', 'Người lớn', 'guests', 'number')}
              {field('childCount', 'Trẻ em', 'guests', 'number')}
            </div>
            <TourRequestTripFields values={values} set={set} hints={hints} areaNames={areaNames} />
            <label className={s.field}>
              <span>Yêu cầu cụ thể</span>
              <Textarea
                aria-label="Yêu cầu cụ thể"
                maxLength={2000}
                value={values.requirements}
                onChange={(e) => set({ requirements: e.target.value })}
                placeholder="Ví dụ: 4 sao gần biển, ăn chay 3 suất, đón sân bay Nội Bài…"
              />
            </label>
            <RequestItineraryFields
              rows={values.itinerary}
              provinces={provinceNames}
              onChange={(itinerary) => set({ itinerary })}
            />
          </fieldset>
          {[shownGuests, dates].filter(Boolean).map((message) => (
            <p key={message} role="alert" className={s.error}>
              {message}
            </p>
          ))}
          <TourRequestError error={save.error} />
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={save.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={save.isPending || !partnerAgentId || !!guests || !!dates}>
              {save.isPending ? 'Đang lưu…' : request ? 'Lưu yêu cầu' : 'Ghi nhận yêu cầu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
