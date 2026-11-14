import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTour } from '../hooks/use-tours';
import { isTourOwner } from '../utils/ownership';
import { unitLabel } from '../utils/tour-items';
import { TourError, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { SERVICE_CATEGORIES } from '../services/tours.types';
import s from './TourDetailPage.module.css';
import { TourQuotationList } from '../components/TourQuotationList';
import { DuplicateTourButton } from '../components/DuplicateTourButton';
import { DeleteTourButton } from '../components/DeleteTourButton';

export function TourDetailPage() {
  const { tourId = '' } = useParams();
  const query = useTour(tourId);
  const { can, user } = usePermissions();
  const [tab, setTab] = useState<'info' | 'days' | 'quotes'>('days');
  if (query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải tour…</p>
      </TourPage>
    );
  if (query.error || !query.data)
    return (
      <TourPage>
        <Button variant="outline" asChild>
          <Link to="/tours">← Danh sách tour</Link>
        </Button>
        <TourError error={query.error} retry={() => void query.refetch()} />
      </TourPage>
    );
  const tour = query.data;
  const usable = can('quotes.edit') && tour.status !== 'ARCHIVED';
  const owner = isTourOwner(tour, user?.id);
  const editable = usable && owner;
  return (
    <TourPage>
      <TourHeading
        title={tour.name}
        description={`${tour.code} · ${tour.durationDays} ngày · Tour mẫu · ${tour.status === 'ARCHIVED' ? 'Đã lưu trữ' : tour.status === 'ACTIVE' ? 'Đang hoạt động' : 'Bản nháp'} · Người tạo: ${owner ? 'Bạn' : tour.createdByName}`}
        actions={
          <>
            {editable && (
              <Button variant="outline" asChild>
                <Link to={`/tours/${tourId}/edit`}>Sửa thông tin</Link>
              </Button>
            )}
            {usable && <DuplicateTourButton tourId={tour.id} tourName={tour.name} />}
            {editable && <DeleteTourButton tourId={tour.id} tourName={tour.name} redirectTo="/tours" />}
            {usable && (
              <Button asChild>
                <Link to={`/tours/${tourId}/quotation/new`}>Tạo báo giá</Link>
              </Button>
            )}
          </>
        }
      />
      {!owner && (
        <TourNotice>
          Tour mẫu dùng chung của {tour.createdByName}. Bạn xem và tạo báo giá được; chỉ người tạo được sửa
          tour này — muốn chỉnh thì bấm Nhân bản để có bản của riêng bạn.
        </TourNotice>
      )}
      <div className={s.tabs} role="tablist" aria-label="Thông tin tour">
        <button
          role="tab"
          id="tour-info-tab"
          aria-controls="tour-panel"
          aria-selected={tab === 'info'}
          onClick={() => setTab('info')}
        >
          Thông tin tour
        </button>
        <button
          role="tab"
          id="tour-days-tab"
          aria-controls="tour-panel"
          aria-selected={tab === 'days'}
          onClick={() => setTab('days')}
        >
          Lịch trình theo ngày
        </button>
        <button role="tab" aria-selected={tab === 'quotes'} onClick={() => setTab('quotes')}>
          Báo giá của tour
        </button>
      </div>
      <div
        role="tabpanel"
        id="tour-panel"
        aria-labelledby={tab === 'info' ? 'tour-info-tab' : 'tour-days-tab'}
        className={s.content}
      >
        {tab === 'quotes' ? (
          <TourQuotationList tourId={tourId} />
        ) : tab === 'info' ? (
          <TourPanel title="Thông tin tour">
            <dl className={s.info}>
              <dt>Mã tour</dt>
              <dd>{tour.code}</dd>
              <dt>Tên tour</dt>
              <dd>{tour.name}</dd>
              <dt>Thời lượng</dt>
              <dd>{tour.durationDays} ngày</dd>
              <dt>Lịch trình</dt>
              <dd>
                {tour.days.filter((d) => d.description || d.items.length).length}/{tour.durationDays} ngày đã
                soạn
              </dd>
            </dl>
            <TourNotice>
              Đây là chương trình mẫu. Giá dịch vụ sẽ được chọn theo ngày khởi hành và phân khúc khi lập báo
              giá cho đoàn.
            </TourNotice>
          </TourPanel>
        ) : (
          <>
            <h2 className={s.sectionTitle}>Lịch trình theo ngày</h2>
            {tour.days.map((day) => (
              <TourPanel key={day.id}>
                <div className={s.dayHeading}>
                  <h2>
                    Ngày {day.dayNumber} · {day.title || 'Chưa có tiêu đề'}
                  </h2>
                  {editable && (
                    <Button variant="outline" asChild>
                      <Link to={`/tours/${tourId}/days/${day.dayNumber}/edit?pick=supplier`}>
                        Chọn / đổi dịch vụ NCC
                      </Link>
                    </Button>
                  )}
                </div>
                <TourNotice>Chương trình do BBK soạn · Chưa liên kết nguồn lịch trình NCC</TourNotice>
                <p className={s.description}>{day.description || 'Chưa soạn nội dung ngày này.'}</p>
                <div className={s.services}>
                  {/* Theo đúng thứ tự đã sắp ở màn sửa ngày (itemOrder), không gom theo loại. */}
                  {day.items.map((item, index) => (
                    <section key={item.id}>
                      <h3>
                        {index + 1}.{' '}
                        {item.serviceCategory ? SERVICE_CATEGORIES[item.serviceCategory] : 'Chưa phân loại'}
                      </h3>
                      <p>
                        {item.description}
                        <small>
                          {item.quantity ?? '—'} {unitLabel(item.unit)}
                        </small>
                      </p>
                    </section>
                  ))}
                </div>
                <div className={s.dayFooter}>
                  <TourNotice>{day.items.length} dịch vụ dự kiến · Chưa tính giá</TourNotice>
                  {editable && (
                    <Button variant="outline" asChild>
                      <Link to={`/tours/${tourId}/days/${day.dayNumber}/edit`}>
                        Chỉnh sửa ngày {day.dayNumber}
                      </Link>
                    </Button>
                  )}
                </div>
              </TourPanel>
            ))}
          </>
        )}
      </div>
      <Button variant="outline" asChild>
        <Link to="/tours">← Danh sách tour</Link>
      </Button>
    </TourPage>
  );
}
