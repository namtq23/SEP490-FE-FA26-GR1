import { useEffect } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { suggestSegment } from '../utils/segment-suggest';
import type { QuoteHeaderErrors } from '../utils/quote-header';
import { PartnerPicker } from '@/features/partners/components/PartnerPicker';
import { usePartner } from '@/features/partners/hooks/use-partners';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import { TourError, TourField, TourPanel } from './TourUi';
import { addDays } from '@/lib/dates';
import s from './TourQuoteFields.module.css';

export function TourQuoteFields({
  partnerId,
  setPartnerId,
  startDate,
  setStartDate,
  days,
  paying,
  setPaying,
  foc,
  setFoc,
  segmentId,
  setSegmentId,
  errors = {},
}: {
  partnerId?: number;
  setPartnerId: (id?: number) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  days: number;
  /** Số khách điều khiển từ trang cha để gợi ý lại số lượng dịch vụ khi đổi. */
  paying: number | null;
  setPaying: (n: number | null) => void;
  foc: number | null;
  setFoc: (n: number | null) => void;
  /** Thị trường khách (phân khúc) điều khiển từ trang cha để xem trước giá theo thị trường. */
  segmentId: number | null;
  setSegmentId: (id: number | null) => void;
  /** Lỗi từng ô (sau khi bấm Tạo). */
  errors?: QuoteHeaderErrors;
}) {
  const segments = useSegments();
  const partner = usePartner(partnerId);
  const country = partner.data?.country ?? null;
  const active = (segments.data ?? []).filter((v) => !v.disabled);
  const suggested = suggestSegment(country, active);
  // Chọn đối tác khi chưa có phân khúc → tự điền phân khúc khớp quốc gia (seller vẫn đổi được).
  useEffect(() => {
    if (segmentId === null && suggested) setSegmentId(Number(suggested.id));
  }, [suggested, segmentId, setSegmentId]);
  const today = new Date().toISOString().slice(0, 10);
  const past = !!startDate && startDate < today;
  const guests = Math.max(0, paying ?? 0) + Math.max(0, foc ?? 0);
  return (
    <>
      <TourPanel title="Thông tin đối tác & đoàn">
        <div className={s.two}>
          <div className={s.field}>
            <label htmlFor="tour-partner">Đối tác (To) *</label>
            <PartnerPicker
              id="tour-partner"
              value={partnerId}
              invalid={!!errors.partner}
              onChange={(p) => setPartnerId(p?.id)}
            />
            <FieldError message={errors.partner} />
            {partnerId && (
              <p className={s.hint}>
                Quốc gia: <strong>{country || 'chưa khai'}</strong> · từ danh bạ đối tác · gửi từ BBK Travel
              </p>
            )}
          </div>
          <TourField label="Thị trường khách *">
            <select
              name="marketSegmentId"
              aria-invalid={!!errors.segment || undefined}
              value={segmentId ?? ''}
              onChange={(e) => setSegmentId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="" disabled>
                Chọn thị trường
              </option>
              {active.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            {/* Thị trường (Đông Á, Âu Mỹ…) quyết định dòng giá NCC; mức sang/bình dân là hạng sao KS. */}
            <span className={s.hint}>
              {suggested && Number(suggested.id) === segmentId
                ? `Gợi ý theo quốc gia ${country} — đổi được nếu đoàn khác thị trường.`
                : 'NCC báo giá riêng theo thị trường khách — dùng để tra giá.'}
            </span>
            <FieldError message={errors.segment} />
          </TourField>
        </div>
        <TourError error={segments.error} retry={() => void segments.refetch()} />
        <div className={s.dates}>
          <TourField label="Ngày khởi hành *">
            <Input
              name="startDate"
              type="date"
              value={startDate}
              aria-invalid={!!errors.startDate || undefined}
              aria-describedby={past ? 'start-past' : undefined}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <FieldError message={errors.startDate} />
          </TourField>
          <TourField label={`Ngày kết thúc (${days} ngày)`}>
            <Input
              value={startDate ? formatDate(addDays(startDate, days - 1)) : '—'}
              readOnly
              tabIndex={-1}
            />
          </TourField>
        </div>
        {past && (
          <p id="start-past" role="note" className={s.warn}>
            Ngày khởi hành đã qua — chỉ dùng khi nhập lại báo giá cũ. Giá được lấy theo ngày này trong Kho
            giá.
          </p>
        )}
        <div className={s.guests}>
          <CountField
            label="Khách trả tiền *"
            name="payingGuestCount"
            value={paying}
            min={1}
            error={errors.paying}
            onChange={setPaying}
          />
          <CountField
            label="FOC (miễn phí)"
            name="focGuestCount"
            value={foc}
            min={0}
            error={errors.foc}
            onChange={setFoc}
          />
          <p className={s.total} aria-live="polite">
            <span>
              = <strong>{guests}</strong> khách
            </span>
            <span>Số lượng dịch vụ bên dưới gợi ý theo tổng này.</span>
          </p>
        </div>
        <details className={s.notes}>
          <summary>Ghi chú cho đoàn (không bắt buộc)</summary>
          <TourField label="Chuyến bay / ghi chú">
            <Textarea
              name="flightInfo"
              rows={2}
              maxLength={1000}
              placeholder="vd VN123 · 08:30 đến DAD; đoàn có 2 khách ăn chay…"
            />
          </TourField>
        </details>
      </TourPanel>
      <TourPanel title="Giá & chính sách áp dụng · USD">
        <div className={s.policy}>
          <TourField label="Tỷ giá VND / USD *">
            <Input
              name="exchangeRate"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={!!errors.exchangeRate || undefined}
              placeholder="vd 25400"
            />
            <FieldError message={errors.exchangeRate} />
          </TourField>
          <TourField label="Markup mặc định (%) *">
            <Input
              name="markupPercent"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={15}
              aria-invalid={!!errors.markupPercent || undefined}
            />
            <FieldError message={errors.markupPercent} />
          </TourField>
          <TourField label="Phụ thu phòng đơn (USD/khách)">
            <Input
              name="singleRoomSupplement"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Để trống nếu không có"
              aria-invalid={!!errors.singleRoomSupplement || undefined}
            />
            {errors.singleRoomSupplement ? (
              <FieldError message={errors.singleRoomSupplement} />
            ) : (
              <span className={s.hint}>Khách ở phòng một mình trả thêm cho cả chuyến.</span>
            )}
          </TourField>
          <TourField label="Hiệu lực báo giá đến *">
            <Input
              name="validUntil"
              type="date"
              min={today}
              aria-invalid={!!errors.validUntil || undefined}
            />
            {errors.validUntil ? (
              <FieldError message={errors.validUntil} />
            ) : (
              <span className={s.hint}>Từ hôm nay trở đi.</span>
            )}
          </TourField>
        </div>
        <label className={s.check}>
          <input name="isNoShopping" type="checkbox" defaultChecked />
          <span>
            Không mua sắm
            <small>Đoàn không ghé điểm mua sắm.</small>
          </span>
        </label>
      </TourPanel>
    </>
  );
}

/** Ô số người gọn: nút −/+ và ô số hẹp (thay ô nhập rộng cả cột). */
function CountField({
  label,
  name,
  value,
  min,
  error,
  onChange,
}: {
  label: string;
  name: string;
  value: number | null;
  min: number;
  error?: string;
  onChange: (n: number | null) => void;
}) {
  const n = value ?? min;
  const id = `count-${name}`;
  return (
    <div className={s.count}>
      <label htmlFor={id}>{label}</label>
      <div className={s.stepper} data-invalid={!!error || undefined}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Bớt ${label}`}
          disabled={n <= min}
          onClick={() => onChange(Math.max(min, n - 1))}
        >
          <Minus aria-hidden />
        </Button>
        <input
          id={id}
          name={name}
          aria-invalid={!!error || undefined}
          inputMode="numeric"
          value={value ?? ''}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '');
            onChange(v === '' ? null : Math.min(10000, Number(v)));
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Thêm ${label}`}
          onClick={() => onChange(n + 1)}
        >
          <Plus aria-hidden />
        </Button>
      </div>
      <FieldError message={error} />
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className={s.error}>
      {message}
    </span>
  );
}
