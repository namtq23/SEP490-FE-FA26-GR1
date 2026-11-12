import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTour } from '../hooks/use-tours';
import { TourError, TourHeading, TourNotice, TourPage, TourPanel } from '../components/TourUi';
import { SERVICE_CATEGORIES } from '../services/tours.types';
import s from './TourDetailPage.module.css';
import { TourQuotationList } from '../components/TourQuotationList';

export function TourDetailPage() {
  const { tourId = '' } = useParams();
  const query = useTour(tourId);
  const { can } = usePermissions();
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
  const editable = can('quotes.edit') && tour.status !== 'ARCHIVED';
  return (
    <TourPage>
      <TourHeading
        title={tour.name}
        description={`${tour.code} · ${tour.durationDays} ngày · Tour mẫu · ${tour.status === 'ARCHIVED' ? 'Đã lưu trữ' : tour.status === 'ACTIVE' ? 'Đang hoạt động' : 'Bản nháp'}`}
        actions={
          <>
            {editable && (
              <Button variant="outline" asChild>
                <Link to={`/tours/${tourId}/edit`}>Sửa thông tin</Link>
              </Button>
            )}
            {editable && (
              <Button asChild>
                <Link to={`/tours/${tourId}/quotation/new`}>Tạo báo giá</Link>
              </Button>
            )}
          </>
        }
      />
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
                  {Object.entries(SERVICE_CATEGORIES).map(([category, label]) => {
                    const items = day.items.filter((i) => i.serviceCategory === category);
                    if (!items.length) return null;
                    return (
                      <section key={category}>
                        <h3>{label}</h3>
                        {items.map((item) => (
                          <p key={item.id}>
                            {item.description}
                            <small>
                              {item.quantity ?? '—'} {item.unit ?? ''}
                            </small>
                          </p>
                        ))}
                      </section>
                    );
                  })}
                  {day.items
                    .filter((i) => !i.serviceCategory)
                    .map((i) => (
                      <section key={i.id}>
                        <h3>Chưa phân loại</h3>
                        <p>{i.description}</p>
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
