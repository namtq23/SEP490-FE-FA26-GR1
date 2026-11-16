import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { copyInfo } from '../utils/tour-code';
import type { TourDetail } from '../services/tours.types';
import s from './TourStatusPanel.module.css';

/** Ngày còn thiếu để Hoàn tất (khớp kiểm tra của BE: mỗi ngày có tiêu đề + ít nhất 1 dịch vụ). */
const missingDays = (tour: TourDetail) =>
  tour.days.filter((d) => !d.title?.trim() || !d.items.length).map((d) => d.dayNumber);

/** Thanh trạng thái Nháp / Hoàn tất cho chủ tour + dòng "Bản sao của …" cho tour nhân bản. */
export function TourStatusPanel({ tour, owner }: { tour: TourDetail; owner: boolean }) {
  const mutation = useTourMutation(String(tour.id));
  const [params] = useSearchParams();
  const copy = copyInfo(tour.code);
  const missing = missingDays(tour);
  return (
    <>
      {copy && (
        <CopyOrigin
          rootId={copy.rootId}
          rootCode={copy.rootCode}
          fresh={params.has('copied') && owner}
          tourId={tour.id}
        />
      )}
      {owner && tour.status === 'DRAFT' && (
        <div className={s.panel} data-tone="draft" role="status">
          <div>
            <strong>Nháp — chỉ bạn thấy tour này.</strong>
            <p>
              {missing.length
                ? `Còn ngày ${missing.join(', ')} thiếu tiêu đề hoặc dịch vụ. Soạn đủ rồi bấm Hoàn tất để seller khác dùng được.`
                : 'Đã đủ nội dung. Bấm Hoàn tất để seller khác thấy và tạo báo giá từ tour này.'}
            </p>
            {mutation.error && <p className={s.error}>{mutation.error.message}</p>}
          </div>
          {missing.length ? (
            <Button variant="outline" asChild>
              <Link to={`/tours/${tour.id}/days/${missing[0]}/edit`}>Soạn ngày {missing[0]}</Link>
            </Button>
          ) : (
            <Button
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate(
                  { kind: 'status', status: 'ACTIVE' },
                  { onSuccess: () => toast.success('Tour đã Hoàn tất — seller khác đã thấy tour này.') },
                )
              }
            >
              {mutation.isPending ? 'Đang lưu…' : 'Hoàn tất tour'}
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function CopyOrigin({
  rootId,
  rootCode,
  fresh,
  tourId,
}: {
  rootId: number;
  rootCode: string;
  fresh: boolean;
  tourId: number;
}) {
  const root = useTour(String(rootId));
  const label = root.data ? `${rootCode} · ${root.data.name}` : rootCode;
  return (
    <div className={s.panel} data-tone={fresh ? 'fresh' : 'info'}>
      <div>
        <strong>Bản sao của {root.data ? <Link to={`/tours/${rootId}`}>{label}</Link> : label}</strong>
        {fresh && (
          <p>Bạn vừa nhân bản tour này. Hãy đổi tên, mô tả và dịch vụ cho bản này trước khi Hoàn tất.</p>
        )}
      </div>
      {fresh && (
        <Button variant="outline" asChild>
          <Link to={`/tours/${tourId}/edit`}>Sửa thông tin</Link>
        </Button>
      )}
    </div>
  );
}

/** Chủ tour đưa tour đang dùng chung về Nháp (đặt cạnh nhãn trạng thái ở đầu trang). */
export function UnpublishButton({ tourId }: { tourId: number }) {
  const mutation = useTourMutation(String(tourId));
  return (
    <Button
      variant="link"
      size="sm"
      className="h-auto p-0 text-caption"
      disabled={mutation.isPending}
      title="Seller khác sẽ không thấy tour cho đến khi Hoàn tất lại"
      onClick={() => {
        if (window.confirm('Chuyển về Nháp? Seller khác sẽ không thấy tour này cho đến khi Hoàn tất lại.'))
          mutation.mutate(
            { kind: 'status', status: 'DRAFT' },
            { onSuccess: () => toast.success('Tour đã về Nháp.') },
          );
      }}
    >
      Chuyển về Nháp
    </Button>
  );
}
