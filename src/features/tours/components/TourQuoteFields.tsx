import { Input } from '@/components/ui/input';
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
  /** Phân khúc điều khiển từ trang cha để xem trước giá theo phân khúc. */
  segmentId: number | null;
  setSegmentId: (id: number | null) => void;
}) {
  const segments = useSegments();
  const partner = usePartner(partnerId);
  return (
    <>
      <TourPanel title="Thông tin đối tác & đoàn">
        <div className={s.two}>
          <TourField label="Từ (From)">
            <Input value="BBK Travel" readOnly />
          </TourField>
          <div>
            <label htmlFor="tour-partner">Đến / Đối tác (To) *</label>
            <PartnerPicker id="tour-partner" value={partnerId} onChange={(p) => setPartnerId(p?.id)} />
          </div>
        </div>
        <div className={s.two}>
          <TourField label="Quốc gia đối tác">
            <Input value={partner.data?.country ?? '—'} readOnly />
          </TourField>
          <TourField label="Phân khúc *">
            <select
              name="marketSegmentId"
              required
              value={segmentId ?? ''}
              onChange={(e) => setSegmentId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="" disabled>
                Chọn phân khúc
              </option>
              {segments.data
                ?.filter((v) => !v.disabled)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </TourField>
        </div>
        <TourError error={segments.error} retry={() => void segments.refetch()} />
        <div className={s.three}>
          <TourField label="Ngày khởi hành *">
            <Input
              name="startDate"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </TourField>
          <TourField label="Ngày kết thúc">
            <Input value={startDate ? addDays(startDate, days - 1) : ''} readOnly />
          </TourField>
          <TourField label="Giờ bay / Lịch bay">
            <Input name="flightInfo" maxLength={1000} placeholder="Thông tin chuyến bay nếu đã biết" />
          </TourField>
        </div>
        <div className={s.two}>
          <TourField label="Khách trả tiền *">
            <Input
              name="payingGuestCount"
              type="number"
              required
              min={1}
              max={10000}
              value={paying ?? ''}
              onChange={(e) => setPaying(e.target.value === '' ? null : Number(e.target.value))}
            />
          </TourField>
          <TourField label="FOC đoàn">
            <Input
              name="focGuestCount"
              type="number"
              required
              min={0}
              max={10000}
              value={foc ?? ''}
              onChange={(e) => setFoc(e.target.value === '' ? null : Number(e.target.value))}
            />
          </TourField>
        </div>
      </TourPanel>
      <TourPanel title="Giá & chính sách áp dụng">
        <div className={s.four}>
          <TourField label="Tiền tệ">
            <Input value="USD" readOnly />
          </TourField>
          <TourField label="Tỷ giá VND / USD *">
            <Input
              name="exchangeRate"
              type="number"
              step="any"
              min="0.000001"
              required
              placeholder="Nhập tỷ giá sử dụng"
            />
          </TourField>
          <TourField label="Markup mặc định (%) *">
            <Input
              name="markupPercent"
              type="number"
              min={0}
              max={999}
              step="any"
              defaultValue={15}
              required
            />
          </TourField>
          <TourField label="Phòng đơn / toàn tour (USD)">
            <Input name="singleRoomSupplement" type="number" min={0} step="any" />
          </TourField>
        </div>
        <div className={s.two}>
          <TourField label="Hiệu lực báo giá đến *">
            <Input name="validUntil" type="date" required />
          </TourField>
          <label>
            <input name="isNoShopping" type="checkbox" defaultChecked /> Không mua sắm
          </label>
        </div>
      </TourPanel>
    </>
  );
}
