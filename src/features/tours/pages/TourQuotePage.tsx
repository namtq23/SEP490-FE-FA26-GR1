import { useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { usePricePreview, useTour } from '../hooks/use-tours';
import { TourQuoteFields } from '../components/TourQuoteFields';
import { TourQuoteQuantities } from '../components/TourQuoteQuantities';
import { suggestRows, validateRows, type QuantityRows, type QuoteService } from '../utils/quote-rows';
import { TourError, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { tourQuotationService } from '../services/tour-quotation.api';
import { toQuotationDetail } from '@/features/quotes/services/quotation-detail.api';
import { quoteKeys } from '@/features/quotes/hooks/use-quotes';
import type { TourDetail } from '../services/tours.types';
import s from './TourQuotePage.module.css';
export function TourQuotePage() {
  const { tourId = '' } = useParams();
  const q = useTour(tourId);
  if (q.isPending)
    return (
      <TourPage>
        <p>Đang tải tour…</p>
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
  const [partnerId, setPartnerId] = useState<number>();
  const [startDate, setStartDate] = useState('');
  const services = useMemo<QuoteService[]>(
    () => tour.days.flatMap((d) => d.items.map((i) => ({ ...i, day: d.dayNumber }))),
    [tour.days],
  );
  const [paying, setPaying] = useState<number | null>(20);
  const [foc, setFoc] = useState<number | null>(1);
  const [segmentId, setSegmentId] = useState<number | null>(null);
  const preview = usePricePreview(String(tour.id), startDate, segmentId);
  const guests = Math.max(0, paying ?? 0) + Math.max(0, foc ?? 0);
  const [rows, setRows] = useState<QuantityRows>(() => suggestRows(services, guests));
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateRows(services, rows) : {};
  const invalid = Object.keys(errors).length > 0;
  /** Đổi số khách → gợi ý lại các ô chưa sửa tay. */
  function changeGuests(nextPaying: number | null, nextFoc: number | null) {
    setPaying(nextPaying);
    setFoc(nextFoc);
    const n = Math.max(0, nextPaying ?? 0) + Math.max(0, nextFoc ?? 0);
    setRows((old) => suggestRows(services, n, old));
  }
  const create = useMutation({
    mutationFn: (input: Parameters<typeof tourQuotationService.create>[1]) =>
      tourQuotationService.create(String(tour.id), input),
    onSuccess: (raw) => {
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
        description={`Tour gốc: ${tour.code} · ${tour.name} · ${tour.durationDays} ngày`}
        actions={
          <Button asChild variant="outline">
            <Link to={`/tours/${tour.id}`}>← Chi tiết tour</Link>
          </Button>
        }
      />
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (!partnerId) return;
          setShowErrors(true);
          if (Object.keys(validateRows(services, rows)).length) return;
          const data = new FormData(e.currentTarget);
          create.mutate({
            partnerAgentId: partnerId,
            marketSegmentId: Number(data.get('marketSegmentId')),
            startDate,
            validUntil: String(data.get('validUntil')),
            payingGuestCount: paying ?? 0,
            focGuestCount: foc ?? 0,
            currencyCode: 'USD',
            exchangeRate: Number(data.get('exchangeRate')),
            markupPercent: Number(data.get('markupPercent')),
            singleRoomSupplement:
              data.get('singleRoomSupplement') === '' ? null : Number(data.get('singleRoomSupplement')),
            isNoShopping: data.has('isNoShopping'),
            flightInfo: String(data.get('flightInfo') ?? ''),
            items: services.map((item) => ({
              tourItemId: item.id,
              quantity: rows[item.id]!.quantity!,
              unit: rows[item.id]!.unit!,
              occurrenceCount: rows[item.id]!.times!,
              supplierFocQuantity: 0,
              servicePriceId: null,
            })),
          });
        }}
      >
        <fieldset disabled={create.isPending} className={s.form}>
          <TourQuoteFields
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
          />
          <TourPanel title="Xác nhận số lượng dịch vụ">
            <TourQuoteQuantities
              services={services}
              rows={rows}
              setRows={setRows}
              guests={guests}
              errors={errors}
              preview={
                startDate && segmentId
                  ? { rows: preview.data, loading: preview.isFetching, error: preview.error }
                  : null
              }
            />
            {!services.length && (
              <TourNotice>
                Tour chưa có dịch vụ. Bạn có thể thêm dịch vụ trong chi tiết báo giá sau khi tạo.
              </TourNotice>
            )}
          </TourPanel>
          {invalid && (
            <p role="alert" className={s.invalid}>
              Còn dòng số lượng chưa hợp lệ — sửa các ô báo đỏ rồi tạo lại.
            </p>
          )}
          <TourError error={create.error} />
          <Button type="submit" disabled={!partnerId || services.some((i) => !i.serviceCategory)}>
            {create.isPending ? 'Đang tạo…' : 'Tạo & mở chương trình đoàn'}
          </Button>
          {services.some((i) => !i.serviceCategory) && (
            <TourNotice>Cần phân loại dịch vụ trong tour mẫu trước khi tạo báo giá.</TourNotice>
          )}
        </fieldset>
      </form>
    </TourPage>
  );
}
