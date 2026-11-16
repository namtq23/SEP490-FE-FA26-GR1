import { Pencil } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTour } from '../hooks/use-tours';
import { useTourCrumb } from '../hooks/use-tour-crumb';
import { isTourOwner } from '../utils/ownership';
import { unitLabel } from '../utils/tour-items';
import { TourError, TourNotice, TourPage } from '../components/TourUi';
import { SERVICE_CATEGORIES, type TourDetail } from '../services/tours.types';
import s from './TourDetailPage.module.css';
import { TourQuotationList } from '../components/TourQuotationList';
import { DuplicateTourButton } from '../components/DuplicateTourButton';
import { DeleteTourButton } from '../components/DeleteTourButton';
import { TourStatusPanel } from '../components/TourStatusPanel';
import { DayOrderPanel } from '../components/DayOrderPanel';
import { CODE_HINT } from '../utils/tour-code';

const STATUS: Record<string, string> = { DRAFT: 'Nháp', ACTIVE: 'Hoàn tất', ARCHIVED: 'Đã lưu trữ' };
const linked = (i: TourDetail['days'][number]['items'][number]) =>
  [i.roomTypeId, i.vehicleRouteId, i.visaServiceId, i.menuPackageId, i.ticketTypeId].some((v) => v !== null);

export function TourDetailPage() {
  const { tourId = '' } = useParams();
  const query = useTour(tourId);
  useTourCrumb(query.data);
  const { can, user } = usePermissions();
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
  const items = tour.days.flatMap((d) => d.items);
  const filledDays = tour.days.filter((d) => d.items.length > 0).length;
  const linkedCount = items.filter(linked).length;
  return (
    <TourPage>
      {/* Thanh tiêu đề dính: thao tác chính luôn trong tầm mắt khi cuộn lịch trình. */}
      <header className={s.bar}>
        <div className={s.barTitle}>
          <h1>{tour.name}</h1>
          <p>
            <span className={s.code} title={CODE_HINT}>
              {tour.code}
            </span>
            <span className={s.badge} data-status={tour.status}>
              {STATUS[tour.status] ?? tour.status}
            </span>
            <span>{tour.durationDays} ngày</span>
            <span>Người tạo: {owner ? 'Bạn' : tour.createdByName}</span>
          </p>
        </div>
        <div className={s.barActions}>
          {editable && <DeleteTourButton tourId={tour.id} tourName={tour.name} redirectTo="/tours" />}
          {usable && <DuplicateTourButton tourId={tour.id} tourName={tour.name} tourCode={tour.code} />}
          {usable && (
            <Button asChild>
              <Link to={`/tours/${tourId}/quotation/new`}>Tạo báo giá</Link>
            </Button>
          )}
        </div>
      </header>

      <TourStatusPanel tour={tour} owner={owner} />
      {!owner && (
        <TourNotice>
          Tour mẫu dùng chung của {tour.createdByName}. Bạn xem và tạo báo giá được; muốn chỉnh sửa thì bấm{' '}
          <strong>Nhân bản</strong> để có bản của riêng bạn.
        </TourNotice>
      )}

      <div className={s.layout}>
        <main className={s.main}>
          <section className={s.summary} aria-label="Tóm tắt tour">
            <div className={s.summaryHead}>
              <h2>Thông tin tour</h2>
              {editable && (
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/tours/${tourId}/edit`}>
                    <Pencil aria-hidden /> Sửa thông tin
                  </Link>
                </Button>
              )}
            </div>
            {tour.description ? (
              <p className={s.tourDescription}>{tour.description}</p>
            ) : (
              <p className={s.empty}>
                Chưa có mô tả. {editable && <Link to={`/tours/${tourId}/edit`}>Thêm mô tả</Link>}
              </p>
            )}
            <dl className={s.stats}>
              <div>
                <dt>Thời lượng</dt>
                <dd>{tour.durationDays} ngày</dd>
              </div>
              <div>
                <dt>Ngày đã soạn</dt>
                <dd>
                  {filledDays}/{tour.durationDays}
                </dd>
              </div>
              <div>
                <dt>Dịch vụ</dt>
                <dd>{items.length}</dd>
              </div>
              <div>
                <dt>Đã gắn NCC</dt>
                <dd>
                  {linkedCount}/{items.length}
                  <small> — dòng gắn NCC tự lên giá khi báo giá</small>
                </dd>
              </div>
            </dl>
          </section>

          {tour.days.map((day) => (
            <section key={day.id} id={`day-${day.dayNumber}`} className={s.day}>
              <div className={s.dayHead}>
                <h2>
                  <span className={s.dayNo}>Ngày {day.dayNumber}</span>
                  {day.title || 'Chưa có tiêu đề'}
                </h2>
                {editable && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/tours/${tourId}/days/${day.dayNumber}/edit`}>
                      <Pencil aria-hidden /> Sửa ngày {day.dayNumber}
                    </Link>
                  </Button>
                )}
              </div>
              {day.description && <p className={s.description}>{day.description}</p>}
              {day.items.length ? (
                <ol className={s.services}>
                  {/* Theo đúng thứ tự đã sắp ở màn sửa ngày (itemOrder), không gom theo loại. */}
                  {day.items.map((item) => (
                    <li key={item.id}>
                      <span className={s.cat}>
                        {item.serviceCategory ? SERVICE_CATEGORIES[item.serviceCategory] : 'Chưa phân loại'}
                      </span>
                      <span className={s.name}>{item.description}</span>
                      <span className={s.qty}>
                        {item.quantity ?? '—'} {unitLabel(item.unit)}
                      </span>
                      <span className={s.link} data-linked={linked(item) || undefined}>
                        {linked(item) ? 'Gắn NCC' : 'Gõ tay'}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={s.empty}>
                  Chưa có dịch vụ.{' '}
                  {editable && <Link to={`/tours/${tourId}/days/${day.dayNumber}/edit`}>Thêm dịch vụ</Link>}
                </p>
              )}
            </section>
          ))}
        </main>

        <aside className={s.side}>
          {editable ? (
            <DayOrderPanel tour={tour} />
          ) : (
            <nav aria-label="Mục lục ngày" className={s.toc}>
              <h2>Lịch trình</h2>
              <ol>
                {tour.days.map((day) => (
                  <li key={day.id}>
                    <a href={`#day-${day.dayNumber}`}>
                      <span className={s.dot} data-filled={day.items.length > 0 || undefined} aria-hidden />
                      <span className={s.tocNo}>N{day.dayNumber}</span>
                      <span className={s.tocTitle}>{day.title || 'Chưa có tiêu đề'}</span>
                      <span className={s.tocCount}>{day.items.length}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <TourQuotationList tourId={tourId} />
        </aside>
      </div>
    </TourPage>
  );
}
