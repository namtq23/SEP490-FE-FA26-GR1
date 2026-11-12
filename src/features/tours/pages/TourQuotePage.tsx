import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTour } from '../hooks/use-tours';
import { TourQuoteFields } from '../components/TourQuoteFields';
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
  const services = tour.days.flatMap((d) => d.items.map((i) => ({ ...i, day: d.dayNumber })));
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
          const data = new FormData(e.currentTarget);
          create.mutate({
            partnerAgentId: partnerId,
            marketSegmentId: Number(data.get('marketSegmentId')),
            startDate,
            validUntil: String(data.get('validUntil')),
            payingGuestCount: Number(data.get('payingGuestCount')),
            focGuestCount: Number(data.get('focGuestCount')),
            currencyCode: 'USD',
            exchangeRate: Number(data.get('exchangeRate')),
            markupPercent: Number(data.get('markupPercent')),
            singleRoomSupplement:
              data.get('singleRoomSupplement') === '' ? null : Number(data.get('singleRoomSupplement')),
            isNoShopping: data.has('isNoShopping'),
            flightInfo: String(data.get('flightInfo') ?? ''),
            items: services.map((item) => ({
              tourItemId: item.id,
              quantity: Number(data.get(`qty-${item.id}`)),
              unit: String(data.get(`unit-${item.id}`)),
              occurrenceCount: Number(data.get(`times-${item.id}`)),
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
          />
          <TourPanel title="Xác nhận số lượng dịch vụ">
            <TourNotice>
              Số lượng theo đơn vị từng dịch vụ, không tự nhân theo số khách. Dòng chưa có giá còn hiệu lực sẽ
              chờ bạn nhập/chọn giá trong chi tiết báo giá.
            </TourNotice>
            <div className={s.scroll}>
              <table>
                <thead>
                  <tr>
                    <th>Ngày / dịch vụ</th>
                    <th>Số lượng</th>
                    <th>Đơn vị</th>
                    <th>Số lần / đêm</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((item) => (
                    <tr key={item.id}>
                      <td>
                        Ngày {item.day} · {item.description}
                      </td>
                      <td>
                        <Input
                          name={`qty-${item.id}`}
                          type="number"
                          required
                          min="0.01"
                          step="0.01"
                          defaultValue={item.quantity ?? ''}
                          aria-label={`Số lượng ${item.id}`}
                        />
                      </td>
                      <td>
                        <Input
                          name={`unit-${item.id}`}
                          required
                          maxLength={50}
                          defaultValue={item.unit ?? ''}
                          aria-label={`Đơn vị ${item.id}`}
                        />
                      </td>
                      <td>
                        <Input
                          name={`times-${item.id}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          required
                          defaultValue={1}
                          aria-label={`Số lần ${item.id}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!services.length && (
              <TourNotice>
                Tour chưa có dịch vụ. Bạn có thể thêm dịch vụ trong chi tiết báo giá sau khi tạo.
              </TourNotice>
            )}
          </TourPanel>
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
