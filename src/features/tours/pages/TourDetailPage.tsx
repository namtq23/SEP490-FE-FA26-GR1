import { Link2, Pencil } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTour } from '../hooks/use-tours';
import { useTourCrumb } from '../hooks/use-tour-crumb';
import { isTourOwner } from '../utils/ownership';
import { unitLabel } from '../utils/tour-items';
import { mealNote } from '../utils/meals';
import { TourError, TourNotice, TourPage } from '../components/TourUi';
import { SERVICE_CATEGORIES, type TourDetail } from '../services/tours.types';
import s from './TourDetailPage.module.css';
import { TourQuotationList } from '../components/TourQuotationList';
import { DuplicateTourButton } from '../components/DuplicateTourButton';
import { DeleteTourButton } from '../components/DeleteTourButton';
import { TourStatusPanel, UnpublishButton } from '../components/TourStatusPanel';
import { DayOrderPanel } from '../components/DayOrderPanel';
import { CODE_HINT } from '../utils/tour-code';
import { RequestPanelButton, RequestSplit } from '../components/RequestSplit';
import { useRequestPanel } from '../hooks/use-request-panel';

const STATUS: Record<string, string> = { DRAFT: 'Riêng', ACTIVE: 'Dùng chung', ARCHIVED: 'Đã lưu trữ' };
const linked = (i: TourDetail['days'][number]['items'][number]) =>
  [i.roomTypeId, i.vehicleRouteId, i.visaServiceId, i.menuPackageId, i.ticketTypeId].some((v) => v !== null);

export function TourDetailPage() {
  const { tourId = '' } = useParams();
  const query = useTour(tourId);
  useTourCrumb(query.data);
  const { can, user } = usePermissions();
  const requestPanel = useRequestPanel(query.data?.tourRequestId);
  const navigate = useNavigate();
  if (query.isPending)
    return (
      <TourPage>
        <p role="status">Đang tải chương trình…</p>
      </TourPage>
    );
  if (query.error || !query.data)
    return (
      <TourPage>
        <Button variant="outline" asChild>
          <Link to="/tours">← Danh sách chương trình</Link>
        </Button>
        <TourError error={query.error} retry={() => void query.refetch()} />
      </TourPage>
    );
  const tour = query.data;
  const usable = can('quotes.edit') && tour.status !== 'ARCHIVED';
  const owner = isTourOwner(tour, user?.id);
  const editable = usable && owner;
  // Quản trị: chỉ xem tour dùng chung của người khác và gỡ chia sẻ khi cần.
  const moderator = !owner && can('tours.moderate');
  const items = tour.days.flatMap((d) => d.items);
  const filledDays = tour.days.filter((d) => d.items.length > 0).length;
  const linkedCount = items.filter(linked).length;
  const plannedNights = tour.days.reduce((sum, day) => sum + day.nights, 0);
  const displayNights = plannedNights || Math.max(tour.durationDays - 1, 0);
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
            {owner && tour.status === 'ACTIVE' && <UnpublishButton tourId={tour.id} />}
            {moderator && tour.status === 'ACTIVE' && (
              <UnpublishButton
                tourId={tour.id}
                ownerName={tour.createdByName}
                onDone={() => void navigate('/tours')}
              />
            )}
            <span>{tour.durationDays} ngày</span>
            <span>Người tạo: {owner ? 'Bạn' : tour.createdByName}</span>
          </p>
        </div>
        <div className={s.barActions}>
          <RequestPanelButton panel={requestPanel} />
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
      {moderator ? (
        <TourNotice>
          Chương trình dùng chung của {tour.createdByName}. Quản trị chỉ xem; nếu chương trình không còn phù
          hợp (sai lịch trình, người tạo đã nghỉ) thì bấm <strong>Gỡ chia sẻ</strong> để chương trình trở về
          bản nháp của người tạo.
        </TourNotice>
      ) : (
        !owner && (
          <TourNotice>
            Chương trình mẫu dùng chung của {tour.createdByName}. Bạn xem và tạo báo giá được; muốn chỉnh sửa
            thì bấm <strong>Nhân bản</strong> để có bản của riêng bạn.
          </TourNotice>
        )
      )}

      <RequestSplit panel={requestPanel}>
        <div className={s.layout}>
          <main className={s.main}>
            <section className={s.summary} aria-labelledby="tour-info-title">
              <header className={s.summaryHead}>
                <h2 id="tour-info-title">Thông tin chương trình</h2>
                {editable && (
                  <Button variant="link" size="sm" asChild>
                    <Link to={`/tours/${tourId}/edit`}>
                      <Pencil aria-hidden /> Sửa
                    </Link>
                  </Button>
                )}
              </header>
              <div className={s.summaryBody}>
                {tour.description ? (
                  <p className={s.tourDescription}>{tour.description}</p>
                ) : (
                  <p className={s.noDescription}>
                    Chưa có mô tả.{' '}
                    {editable && <Link to={`/tours/${tourId}/edit`}>Thêm điểm nổi bật, đối tượng khách</Link>}
                  </p>
                )}
                <dl className={s.facts}>
                  <Fact
                    label="Thời lượng"
                    value={`${tour.durationDays} ngày ${displayNights} đêm`}
                  />
                  <Fact
                    label="Lịch trình"
                    value={`${filledDays}/${tour.durationDays} ngày`}
                    sub="đã có dịch vụ"
                  />
                  <Fact label="Dịch vụ" value={String(items.length)} sub="trong chương trình" />
                  <Fact
                    label="Tự lên giá"
                    value={`${linkedCount}/${items.length}`}
                    sub="dịch vụ đã gắn NCC"
                  />
                </dl>
                {tour.tourRequestId && items.length > linkedCount && (
                  <TourNotice>
                    {items.length - linkedCount} dòng dịch vụ dự kiến chưa gắn nhà cung cấp.
                  </TourNotice>
                )}
              </div>
            </section>

            <h2 className={s.daysTitle}>Lịch trình theo ngày</h2>
            <ol className={s.timeline}>
              {tour.days.map((day) => (
                <li
                  key={day.id}
                  id={`day-${day.dayNumber}`}
                  className={s.day}
                  data-filled={day.items.length > 0 || undefined}
                >
                  <span className={s.dayBadge} aria-hidden>
                    {day.dayNumber}
                  </span>
                  <div className={s.dayBody}>
                    <div className={s.dayHead}>
                      <h3>
                        <span className="sr-only">Ngày {day.dayNumber}: </span>
                        {day.title || 'Chưa có tiêu đề'}
                      </h3>
                      {editable && (
                        <Button variant="ghost" size="sm" asChild>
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
                              {item.serviceCategory
                                ? SERVICE_CATEGORIES[item.serviceCategory]
                                : 'Chưa phân loại'}
                            </span>
                            <span className={s.name}>
                              {item.description}
                              {mealNote(item.serviceCategory, item.meals) && (
                                <small className={s.meals}>
                                  {mealNote(item.serviceCategory, item.meals)}
                                </small>
                              )}
                            </span>
                            <span className={s.qty}>{item.unit ? `theo ${unitLabel(item.unit)}` : ''}</span>
                            <span className={s.link}>
                              {linked(item) && (
                                <span
                                  role="img"
                                  aria-label="Đã gắn NCC, tự lên giá khi báo giá"
                                  title="Đã gắn NCC — tự lên giá khi báo giá"
                                >
                                  <Link2 size={14} aria-hidden />
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className={s.empty}>
                        Chưa có dịch vụ.{' '}
                        {editable && (
                          <Link to={`/tours/${tourId}/days/${day.dayNumber}/edit`}>Thêm dịch vụ</Link>
                        )}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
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
            {can('quotes.view') && <TourQuotationList tourId={tourId} />}
          </aside>
        </div>
      </RequestSplit>
    </TourPage>
  );
}

/** Ô nhãn — giá trị, cùng kiểu dải "Thông tin đoàn" ở màn báo giá. */
function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className={s.fact}>
      <dt>{label}</dt>
      <dd>
        {value}
        {sub && <span>{sub}</span>}
      </dd>
    </div>
  );
}
