import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTour, useTourMutation } from '../hooks/use-tours';
import { copyInfo } from '../utils/tour-code';
import type { TourDetail } from '../services/tours.types';
import s from './TourStatusPanel.module.css';

/** Ngày còn thiếu để chia sẻ (khớp kiểm tra của BE: mỗi ngày có tiêu đề + ít nhất 1 dịch vụ). */
const missingDays = (tour: TourDetail) =>
  tour.days.filter((d) => !d.title?.trim() || !d.items.length).map((d) => d.dayNumber);

/**
 * Chương trình riêng / dùng chung. Đa số tour là chương trình riêng của một đoàn khách (khoảng 90% báo giá
 * BBK) — dùng báo giá ngay, không cần chia sẻ. "Chia sẻ cho cả phòng" là quyết định chủ động
 * khi tour đủ tốt để seller khác dùng lại, không phải bước bắt buộc.
 */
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
            <strong>Chương trình riêng — chỉ bạn thấy.</strong>{' '}
            <span className={s.muted}>
              {missing.length
                ? `Để chia sẻ cho cả phòng, ngày ${missing.join(', ')} cần có tiêu đề và dịch vụ.`
                : 'Chia sẻ nếu muốn cả phòng dùng lại chương trình này.'}
            </span>
            {mutation.error && <p className={s.error}>{mutation.error.message}</p>}
          </div>
          {missing.length ? (
            <Button variant="ghost" size="sm" asChild>
              <Link to={`/tours/${tour.id}/days/${missing[0]}/edit`}>Soạn ngày {missing[0]}</Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate(
                  { kind: 'status', status: 'ACTIVE' },
                  { onSuccess: () => toast.success('Đã chia sẻ — seller khác thấy và dùng được chương trình này.') },
                )
              }
            >
              {mutation.isPending ? 'Đang chia sẻ…' : 'Chia sẻ cho cả phòng'}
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
          <p>
            Bạn vừa nhân bản chương trình này. Bản sao là chương trình riêng của bạn — đổi tên, mô tả và dịch vụ cho phù hợp.
          </p>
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

/**
 * Thôi chia sẻ: tour dùng chung về lại tour riêng. Chủ tour bấm "Thôi chia sẻ"; Quản trị (`ownerName`)
 * bấm "Gỡ chia sẻ" để gỡ tour của người khác (vd sale đã nghỉ, tour sai) — tour về Nháp của chủ.
 */
export function UnpublishButton({
  tourId,
  ownerName,
  className = 'h-auto p-0 text-caption',
  onDone,
}: {
  tourId: number;
  /** Có = Quản trị gỡ tour của người này. */
  ownerName?: string;
  className?: string;
  onDone?: () => void;
}) {
  const mutation = useTourMutation(String(tourId));
  const moderating = ownerName !== undefined;
  return (
    <Button
      variant="link"
      size="sm"
      className={className}
      disabled={mutation.isPending}
      title="Seller khác sẽ không thấy chương trình này nữa"
      onClick={() => {
        const question = moderating
          ? `Gỡ chia sẻ chương trình của ${ownerName}? Chương trình trở về bản nháp riêng của người tạo; seller khác không thấy nữa (báo giá đã tạo vẫn giữ nguyên).`
          : 'Thôi chia sẻ? Seller khác sẽ không thấy chương trình này nữa (báo giá họ đã tạo vẫn giữ nguyên).';
        if (window.confirm(question))
          mutation.mutate(
            { kind: 'status', status: 'DRAFT' },
            {
              onSuccess: () => {
                toast.success(
                  moderating ? `Đã gỡ chia sẻ chương trình của ${ownerName}.` : 'Chương trình đã trở về chế độ riêng tư.',
                );
                onDone?.();
              },
            },
          );
      }}
    >
      {moderating ? 'Gỡ chia sẻ' : 'Thôi chia sẻ'}
    </Button>
  );
}
