import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Banner } from '@/components/common/Banner';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { quoteDraftKeys, useQuoteDrafts } from '@/features/tours/hooks/use-quote-draft';
import { tourQuotationService } from '@/features/tours/services/tour-quotation.api';
import { formatDate, formatDateTime } from '@/lib/format';
import { DeleteDraft } from './DeleteDraft';

/** Form chưa tạo báo giá được giữ riêng với các báo giá Nháp đã có mã. */
export function QuoteFormDrafts() {
  const forms = useQuoteDrafts();
  const { user } = usePermissions();
  return (
    <section
      aria-labelledby="form-drafts-heading"
      className="space-y-3 rounded-md border border-rule bg-sheet p-4"
    >
      <div>
        <h2 id="form-drafts-heading" className="font-serif text-lg text-ink">
          Form đang nhập dở{forms.data ? ` (${forms.data.length})` : ''}
        </h2>
        <p className="text-sm text-ink-3">
          Chưa tạo báo giá. Tiếp tục điền thông tin từ tour; phần đã nhập được tự lưu trên hệ thống.
        </p>
      </div>
      {forms.isPending ? (
        <p role="status">Đang tải form…</p>
      ) : forms.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được form đang nhập dở"
          detail={forms.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void forms.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : forms.data?.length ? (
        <ul className="divide-y divide-rule">
          {forms.data.map((draft) => (
            <li key={draft.tourId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 space-y-1">
                <Link
                  to={`/tours/${draft.tourId}/quotation/new`}
                  className="font-medium break-words text-primary hover:underline"
                >
                  {draft.tourCode} · {draft.tourName}
                </Link>
                <p className="text-sm text-ink-3">
                  Lưu lúc {formatDateTime(draft.updatedAt)}
                  {draft.payload.startDate ? ` · khởi hành ${formatDate(draft.payload.startDate)}` : ''}
                  {` · ${draft.payload.paying ?? 0}+${draft.payload.foc ?? 0} khách`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DeleteDraft
                  what={`nháp form báo giá của ${draft.tourCode}`}
                  detail="Chỉ xoá phần đã nhập trong form; tour mẫu vẫn giữ nguyên."
                  run={() => tourQuotationService.removeDraft(String(draft.tourId))}
                  refresh={quoteDraftKeys.all(user?.id)}
                />
                <Button asChild>
                  <Link to={`/tours/${draft.tourId}/quotation/new`}>Tiếp tục</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-sm text-ink-3">Không có form đang nhập dở.</p>
      )}
    </section>
  );
}
