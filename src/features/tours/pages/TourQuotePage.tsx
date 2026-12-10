import { useEffect, useMemo, useRef, useState } from 'react';
import { useCurrentExchangeRate } from '@/features/settings/hooks/use-exchange-rates';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Banner } from '@/components/common/Banner/Banner';
import { Button } from '@/components/ui/button';
import { usePricePreview, useTour } from '../hooks/use-tours';
import { useTourCrumb } from '../hooks/use-tour-crumb';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isTourOwner } from '../utils/ownership';
import { TourQuoteFields } from '../components/TourQuoteFields';
import { TourQuoteQuantities } from '../components/TourQuoteQuantities';
import { suggestRows, validateRows, type QuantityRows, type QuoteService } from '../utils/quote-rows';
import { TourError, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { tourQuotationService, type QuantitySuggestion } from '../services/tour-quotation.api';
import { toQuotationDetail } from '@/features/quotes/services/quotation-detail.api';
import { quoteKeys } from '@/features/quotes/hooks/use-quotes';
import { isVisaCategory, type TourDetail } from '../services/tours.types';
import s from './TourQuotePage.module.css';
import { useQuoteDraft } from '../hooks/use-quote-draft';
import { readQuotePrefill } from '../utils/quote-prefill';
import {
  parseDecimal,
  validateQuoteHeader,
  type QuoteHeaderErrors,
  type QuoteHeaderField,
} from '../utils/quote-header';

/** Tên ô trong form → khoá lỗi (đối tác chỉ báo sau khi bấm Tạo vì mở popup cũng làm mất focus). */
const FIELD_BY_NAME: Record<string, QuoteHeaderField> = {
  marketSegmentId: 'segment',
  startDate: 'startDate',
  payingGuestCount: 'paying',
  focGuestCount: 'foc',
  markupPercent: 'markupPercent',
  singleRoomSupplement: 'singleRoomSupplement',
  validUntil: 'validUntil',
};
import type { QuoteDraftPayload } from '../services/tour-quotation.api';
import { formatDateTime, formatTime } from '@/lib/format';

/** Các ô form không điều khiển bằng state (tỷ giá, markup, hiệu lực…) → đọc / ghi theo `name`. */
const CONTROLLED = new Set(['marketSegmentId', 'startDate', 'payingGuestCount', 'focGuestCount']);
function readFields(form: HTMLFormElement | null) {
  const out: Record<string, string | boolean> = {};
  if (!form) return out;
  for (const el of Array.from(form.elements)) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || !el.name) continue;
    if (CONTROLLED.has(el.name)) continue;
    out[el.name] = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked : el.value;
  }
  return out;
}
function writeFields(form: HTMLFormElement, fields: Record<string, string | boolean>) {
  for (const [name, value] of Object.entries(fields)) {
    const el = form.elements.namedItem(name);
    if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = !!value;
    else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.value = String(value);
  }
}
export function TourQuotePage() {
  const { tourId = '' } = useParams();
  const q = useTour(tourId);
  useTourCrumb(q.data);
  if (q.isPending)
    return (
      <TourPage>
        <p>Đang tải chương trình…</p>
      </TourPage>
    );
  if (q.error || !q.data)
    return (
      <TourPage>
        <TourError error={q.error} retry={() => void q.refetch()} />
      </TourPage>
    );
  return <QuoteForm tour={q.data} />;
}
function QuoteForm({ tour }: { tour: TourDetail }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [params] = useSearchParams();
  // Mở từ "Tạo báo giá từ tour này" của yêu cầu tour → điền sẵn đối tác, ngày, số khách, phân khúc, markup.
  const [prefill] = useState(() => readQuotePrefill(params));
  const [partnerId, setPartnerId] = useState<number | undefined>(prefill.partnerId);
  const [startDate, setStartDate] = useState(prefill.startDate);
  const services = useMemo<QuoteService[]>(
    () =>
      tour.days.flatMap((d) =>
        // UC-D09: dòng visa cũ của tour không vào báo giá.
        d.items.filter((i) => !isVisaCategory(i.serviceCategory)).map((i) => ({ ...i, day: d.dayNumber })),
      ),
    [tour.days],
  );
  // Tour riêng có thể còn ngày trống: vẫn cho báo giá, chỉ nhắc để seller không bỏ sót.
  const emptyDays = tour.days.filter((d) => !d.items.length);
  const { user } = usePermissions();
  const canEditTour = isTourOwner(tour, user?.id);
  const [paying, setPaying] = useState<number | null>(prefill.paying ?? 20);
  const [foc, setFoc] = useState<number | null>(prefill.foc ?? 1);
  const [segmentId, setSegmentId] = useState<number | null>(prefill.segmentId);
  const preview = usePricePreview(String(tour.id), startDate, segmentId, paying, foc);
  const guests = Math.max(0, paying ?? 0) + Math.max(0, foc ?? 0);
  /** Gợi ý theo đoàn từ BE (theo tourItemId) — có loại xe đúng số chỗ. */
  const suggestions = useMemo(() => {
    const map = new Map<number, QuantitySuggestion>();
    for (const row of preview.data ?? []) if (row.suggestion) map.set(row.tourItemId, row.suggestion);
    return map;
  }, [preview.data]);
  const [rows, setRows] = useState<QuantityRows>(() => suggestRows(services, guests));
  /** Tổng khách mới đang chờ seller xác nhận có điền lại số lượng hay không. */
  const [refillPrompt, setRefillPrompt] = useState<number | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [headerErrors, setHeaderErrors] = useState<QuoteHeaderErrors>({});
  /** Ô đã rời khỏi (blur) — báo lỗi ngay ô đó, không chờ bấm Tạo. */
  const [touched, setTouched] = useState<ReadonlySet<QuoteHeaderField>>(new Set());
  const shownHeaderErrors: QuoteHeaderErrors = showErrors
    ? headerErrors
    : Object.fromEntries(Object.entries(headerErrors).filter(([k]) => touched.has(k as QuoteHeaderField)));
  /** Đọc các ô không điều khiển bằng state rồi kiểm tra cả phần đầu form. */
  function checkHeader(form: HTMLFormElement | null) {
    const data = form ? new FormData(form) : new FormData();
    const text = (name: string) => String(data.get(name) ?? '');
    return validateQuoteHeader({
      partnerId,
      segmentId,
      startDate,
      paying,
      foc,
      markupPercent: text('markupPercent'),
      singleRoomSupplement: text('singleRoomSupplement'),
      validUntil: text('validUntil'),
      today: new Date().toISOString().slice(0, 10),
    });
  }
  // Bảng số lượng được điền sẵn hợp lệ → lỗi chỉ xuất hiện khi seller sửa sai, hiện ngay.
  const errors = validateRows(services, rows);
  const invalid = showErrors && Object.keys(errors).length > 0;
  /** Đổi số khách → cập nhật state và hỏi có điền lại số lượng theo đoàn không. */
  function changeGuests(nextPaying: number | null, nextFoc: number | null) {
    setPaying(nextPaying);
    setFoc(nextFoc);
    const n = Math.max(0, nextPaying ?? 0) + Math.max(0, nextFoc ?? 0);
    if (n !== guests) setRefillPrompt(n);
  }
  /** Điền lại theo tổng khách đang chờ — giữ nguyên các ô đã sửa tay. */
  function applyRefill() {
    if (refillPrompt === null) return;
    setRows((old) => suggestRows(services, refillPrompt, old, false, suggestions));
    setRefillPrompt(null);
  }
  const formRef = useRef<HTMLFormElement>(null);
  const draft = useQuoteDraft(String(tour.id), (): QuoteDraftPayload => ({
    partnerId,
    startDate,
    paying,
    foc,
    segmentId,
    rows,
    fields: readFields(formRef.current),
  }));
  const markDirty = useRef(draft.markDirty);
  markDirty.current = draft.markDirty;
  const [restore, setRestore] = useState<QuoteDraftPayload['fields'] | null>(null);
  useEffect(() => {
    if (restore && formRef.current) writeFields(formRef.current, restore);
  }, [restore]);
  // So giá trị thật thay vì đếm lần chạy effect (StrictMode chạy effect 2 lần khi mount ở dev).
  const formKey = JSON.stringify([partnerId, startDate, paying, foc, segmentId, rows]);
  const lastKey = useRef(formKey);
  useEffect(() => {
    if (lastKey.current === formKey) return;
    lastKey.current = formKey;
    markDirty.current();
  }, [formKey]);
  // Sau lần bấm Tạo đầu tiên: đổi các ô điều khiển bằng state thì kiểm tra lại (hàm đọc qua ref).
  const checkRef = useRef(checkHeader);
  checkRef.current = checkHeader;
  useEffect(() => {
    setHeaderErrors(checkRef.current(formRef.current));
  }, [partnerId, segmentId, startDate, paying, foc, showErrors]);
  function resumeDraft(payload: QuoteDraftPayload) {
    setPartnerId(payload.partnerId);
    setStartDate(payload.startDate ?? '');
    setPaying(payload.paying);
    setFoc(payload.foc);
    setSegmentId(payload.segmentId);
    // Dịch vụ tour có thể đã đổi sau khi lưu nháp: dòng mới lấy gợi ý, dòng cũ giữ số đã nhập.
    const n = Math.max(0, payload.paying ?? 0) + Math.max(0, payload.foc ?? 0);
    setRows(suggestRows(services, n, payload.rows ?? {}));
    setRestore(payload.fields ?? {});
    draft.resume();
  }
  // Chưa có kỳ tỷ giá cho hôm nay → không tạo được (BE cũng chặn); ô tỷ giá hiện lời nhắc Tổng quản.
  const rate = useCurrentExchangeRate();
  const create = useMutation({
    mutationFn: (input: Parameters<typeof tourQuotationService.create>[1]) =>
      tourQuotationService.create(String(tour.id), input),
    onSuccess: (raw) => {
      draft.clear();
      cache.setQueryData(quoteKeys.detail(String(raw.id)), toQuotationDetail(raw));
      void cache.invalidateQueries({ queryKey: ['quotes'] });
      void cache.invalidateQueries({ queryKey: ['tour-quotations'] });
      navigate(`/quotes/${raw.id}/program`);
    },
  });
  return (
    <TourPage>
      <TourHeading
        title="Tạo báo giá cho đoàn"
        description={`Chương trình gốc: ${tour.code} · ${tour.name} · ${tour.durationDays} ngày`}
        actions={
          <Button asChild variant="outline">
            <Link to={`/tours/${tour.id}`}>← Chi tiết chương trình</Link>
          </Button>
        }
      />
      {prefill.tourRequestId && (
        <Banner
          variant="info"
          title={`Điền sẵn từ yêu cầu tour #${prefill.tourRequestId}`}
          detail={`Đối tác, ngày đi, số khách (số người của yêu cầu đã gồm FOC, 1 FOC mỗi 15 khách trả tiền), thị trường và markup tối thiểu của thị trường lấy từ yêu cầu — cùng giả định với giá ước tính của trợ lý. Nhập tỷ giá rồi kiểm lại trước khi tạo.${
            prefill.children
              ? ` Yêu cầu có ghi ${prefill.children} trẻ em: không tính vào số khách; bản gửi khách tự kèm chính sách giá trẻ em chung.`
              : ''
          }`}
          action={
            <Button asChild variant="outline" size="sm">
              <Link to={`/tour-requests/${prefill.tourRequestId}`}>Xem yêu cầu</Link>
            </Button>
          }
        />
      )}
      {draft.offer && (
        <div className={s.draftOffer} role="status">
          <div>
            <strong>Bạn có bản nháp báo giá cho chương trình này</strong>
            <p>Lưu lúc {formatDateTime(draft.offer.updatedAt)}. Tiếp tục từ nháp hay bắt đầu form mới?</p>
          </div>
          <div className={s.draftActions}>
            <Button variant="outline" onClick={draft.startFresh}>
              Bắt đầu mới
            </Button>
            <Button onClick={() => resumeDraft(draft.offer!.payload)}>Tiếp tục nháp</Button>
          </div>
        </div>
      )}
      <form
        ref={formRef}
        className={s.form}
        noValidate
        onChange={(e) => {
          markDirty.current();
          setHeaderErrors(checkHeader(e.currentTarget));
        }}
        onBlur={(e) => {
          const target = e.target as EventTarget;
          const name =
            target instanceof HTMLInputElement || target instanceof HTMLSelectElement ? target.name : '';
          const field = FIELD_BY_NAME[name];
          if (!field || touched.has(field)) return;
          setTouched(new Set(touched).add(field));
          setHeaderErrors(checkHeader(e.currentTarget));
        }}
        onSubmit={(e) => {
          e.preventDefault();
          setShowErrors(true);
          const header = checkHeader(e.currentTarget);
          setHeaderErrors(header);
          if (Object.keys(header).length || Object.keys(validateRows(services, rows)).length) {
            // Đưa người dùng tới ô sai đầu tiên.
            requestAnimationFrame(() =>
              document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
            );
            return;
          }
          if (!partnerId) return;
          const data = new FormData(e.currentTarget);
          create.mutate({
            partnerAgentId: partnerId,
            marketSegmentId: Number(data.get('marketSegmentId')),
            startDate,
            validUntil: String(data.get('validUntil')),
            payingGuestCount: paying ?? 0,
            focGuestCount: foc ?? 0,
            currencyCode: 'USD',
            markupPercent: parseDecimal(String(data.get('markupPercent')))!,
            singleRoomSupplement: parseDecimal(String(data.get('singleRoomSupplement') ?? '')),
            isNoShopping: data.has('isNoShopping'),
            flightInfo: String(data.get('flightInfo') ?? ''),
            items: services.map((item) => ({
              tourItemId: item.id,
              quantity: rows[item.id]!.quantity!,
              unit: rows[item.id]!.unit!,
              occurrenceCount: rows[item.id]!.times!,
              supplierFocQuantity: 0,
              servicePriceId: rows[item.id]!.price?.id ?? null,
            })),
          });
        }}
      >
        <fieldset disabled={create.isPending} className={s.form}>
          <TourQuoteFields
            errors={shownHeaderErrors}
            partnerId={partnerId}
            setPartnerId={setPartnerId}
            startDate={startDate}
            setStartDate={setStartDate}
            days={tour.durationDays}
            paying={paying}
            setPaying={(n) => changeGuests(n, foc)}
            foc={foc}
            setFoc={(n) => changeGuests(paying, n)}
            segmentId={segmentId}
            setSegmentId={setSegmentId}
            defaultMarkup={prefill.markup ?? undefined}
          />
          {emptyDays.length > 0 && (
            <p className={s.gapNotice} role="note">
              Ngày {emptyDays.map((d) => d.dayNumber).join(', ')} chưa có dịch vụ — báo giá vẫn tạo được, bổ
              sung dịch vụ sau trong màn báo giá
              {canEditTour && (
                <>
                  {' '}
                  hoặc{' '}
                  <Link to={`/tours/${tour.id}/days/${emptyDays[0]!.dayNumber}/edit`}>
                    soạn ngày {emptyDays[0]!.dayNumber} trong chương trình
                  </Link>
                </>
              )}
              .
            </p>
          )}
          {refillPrompt !== null && (
            <Banner
              variant="info"
              title={`Đã đổi tổng khách thành ${refillPrompt} — điền lại số lượng theo đoàn?`}
              detail="Các ô bạn đã sửa tay sẽ được giữ nguyên."
              action={
                <div className={s.draftActions}>
                  <Button type="button" variant="outline" size="sm" onClick={() => setRefillPrompt(null)}>
                    Giữ nguyên
                  </Button>
                  <Button type="button" size="sm" onClick={applyRefill}>
                    Điền lại
                  </Button>
                </div>
              }
            />
          )}
          <TourPanel title="Xác nhận số lượng dịch vụ">
            <TourQuoteQuantities
              services={services}
              rows={rows}
              setRows={setRows}
              guests={guests}
              suggestions={suggestions}
              errors={errors}
              pricing={{ startDate, segmentId }}
              preview={
                startDate && segmentId
                  ? { rows: preview.data, loading: preview.isFetching, error: preview.error }
                  : null
              }
            />
            {!services.length && (
              <TourNotice>
                Chương trình chưa có dịch vụ. Bạn có thể thêm dịch vụ trong chi tiết báo giá sau khi tạo.
              </TourNotice>
            )}
          </TourPanel>
          {invalid && (
            <p role="alert" className={s.invalid}>
              Còn dòng số lượng chưa hợp lệ — sửa các ô báo đỏ rồi tạo lại.
            </p>
          )}
          <TourError error={create.error} />
          <div className={s.submitBar}>
            <span className={s.draftState} aria-live="polite">
              {draft.saving
                ? 'Đang lưu nháp…'
                : draft.error
                  ? `Chưa lưu được nháp: ${draft.error.message}`
                  : draft.dirty
                    ? draft.blocked
                      ? 'Chọn Tiếp tục / Bắt đầu mới ở trên để lưu nháp'
                      : 'Có thay đổi — tự lưu nháp sau 2 giây'
                    : draft.savedAt
                      ? `Đã lưu nháp lúc ${formatTime(draft.savedAt)}`
                      : 'Nháp tự lưu khi bạn nhập'}
            </span>
            {draft.hasSaved && !draft.offer && (
              <Button
                type="button"
                variant="ghost"
                className="text-danger"
                disabled={draft.saving}
                onClick={() => {
                  if (
                    !window.confirm(
                      'Xoá nháp form báo giá này và quay về chương trình? Không khôi phục được.',
                    )
                  )
                    return;
                  void draft
                    .discard()
                    .then(() => {
                      toast.success('Đã xoá nháp báo giá.');
                      navigate(`/tours/${tour.id}`);
                    })
                    .catch((e: unknown) =>
                      toast.error(e instanceof Error ? e.message : 'Chưa xoá được nháp.'),
                    );
                }}
              >
                Xoá nháp
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={draft.blocked || draft.saving || !draft.dirty}
              onClick={draft.saveNow}
            >
              Lưu nháp
            </Button>
            <Button
              type="submit"
              disabled={services.some((i) => !i.serviceCategory) || rate.data?.period === null}
            >
              {create.isPending ? 'Đang tạo…' : 'Tạo & mở chương trình đoàn'}
            </Button>
          </div>
          {services.some((i) => !i.serviceCategory) && (
            <TourNotice>Cần phân loại dịch vụ trong chương trình mẫu trước khi tạo báo giá.</TourNotice>
          )}
        </fieldset>
      </form>
    </TourPage>
  );
}
