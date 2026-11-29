import { ExternalLink, X } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { formatDate, formatNumber } from '@/lib/format';
import { useSegments, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useTourRequest } from '../hooks/use-tour-requests';
import { itineraryOf } from '../utils/request-itinerary';
import { RequestItineraryView } from './RequestItineraryView';
import s from './RequestReference.module.css';

/**
 * Ngăn "Yêu cầu khách" đặt cạnh màn soạn chương trình tour: tóm tắt yêu cầu, lịch trình/khách sạn khách gửi và
 * văn bản gốc — đối chiếu khi soạn mà không phải mở tab khác.
 */
export function RequestReferencePanel({
  requestId,
  highlightDay,
  onClose,
}: {
  requestId: number;
  /** Ngày đang soạn: tô và cuộn tới ngày tương ứng trong lịch trình khách gửi. */
  highlightDay?: number;
  onClose: () => void;
}) {
  const query = useTourRequest(requestId);
  const tiers = useStarTiers();
  const segments = useSegments();
  const r = query.data;
  const days = itineraryOf(r?.extraction);
  const row = (label: string, value: string | null | undefined) =>
    value ? (
      <div className={s.row}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ) : null;

  return (
    <section className={s.panel} aria-label="Yêu cầu khách">
      <header className={s.head}>
        <div className={s.headText}>
          <h2>Yêu cầu khách</h2>
          {r && (
            <p>
              {r.requestCode} · {r.partnerName}
            </p>
          )}
        </div>
        <Button variant="ghost" size="icon" asChild title="Mở trang yêu cầu">
          <Link to={`/tour-requests/${requestId}`} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">Mở trang yêu cầu ở tab mới</span>
          </Link>
        </Button>
        <Button variant="ghost" size="icon" onClick={onClose} title="Ẩn ngăn yêu cầu khách">
          <X aria-hidden className="size-4" />
          <span className="sr-only">Ẩn ngăn yêu cầu khách</span>
        </Button>
      </header>
      {query.isPending && <p className={s.muted}>Đang tải yêu cầu…</p>}
      {query.isError && <p className={s.muted}>Chưa tải được yêu cầu khách.</p>}
      {r && (
        <>
          <dl className={s.facts}>
            {row(
              'Khởi hành',
              r.startDate
                ? `${formatDate(r.startDate)}${r.endDate ? ` – ${formatDate(r.endDate)}` : ''}${r.nights !== null ? ` · ${r.nights} đêm` : ''}`
                : null,
            )}
            {row(
              'Số khách',
              `${formatNumber(r.adultCount ?? 0)} NL · ${formatNumber(r.childCount ?? 0)} TE${r.guideCount ? ` · ${r.guideCount} HDV` : ''}`,
            )}
            {row('Tỉnh/thành', r.areas.map((a) => a.name).join(' – '))}
            {row('Hạng khách sạn', tiers.data?.find((t) => Number(t.id) === r.starTierId)?.name)}
            {row('Thị trường', segments.data?.find((g) => Number(g.id) === r.marketSegmentId)?.name)}
            {row(
              'Ngân sách',
              r.budgetPerPerson !== null
                ? `${formatNumber(r.budgetPerPerson, 2)} ${r.budgetCurrency ?? 'USD'}/khách`
                : null,
            )}
          </dl>
          {r.requirements && (
            <div className={s.block}>
              <h3>Yêu cầu cụ thể</h3>
              <p className={s.prose}>{r.requirements}</p>
            </div>
          )}
          <div className={s.block}>
            <h3>Lịch trình khách gửi</h3>
            {days.length ? (
              <RequestItineraryView days={days} highlightDay={highlightDay} />
            ) : (
              <p className={s.muted}>
                Yêu cầu chưa có lịch trình từng ngày.{' '}
                {r.sourceText ? 'Xem văn bản gốc bên dưới.' : 'Thêm ở "Sửa yêu cầu" nếu khách có gửi.'}
              </p>
            )}
          </div>
          {r.sourceText && (
            <details className={s.block} open={!days.length}>
              <summary>Văn bản gốc đối tác gửi</summary>
              <p className={`${s.prose} ${s.source}`}>{r.sourceText}</p>
            </details>
          )}
        </>
      )}
    </section>
  );
}
