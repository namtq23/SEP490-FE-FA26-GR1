import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FilePen, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { formatDate, formatDateTime } from '@/lib/format';
import { quoteDraftKeys, useQuoteDrafts } from '../hooks/use-quote-draft';
import { tourQuotationService, type QuoteDraftSummary } from '../services/tour-quotation.api';
import s from './PendingFormDrafts.module.css';

/**
 * "Form đang soạn dở" — form "Tạo báo giá cho đoàn" đã nhập nhưng chưa bấm Tạo (tự lưu trên server).
 * Đặt ở đầu tab Nháp của màn Báo giá: một chỗ duy nhất cho mọi thứ chưa gửi khách. Không có nháp thì ẩn.
 */
export function PendingFormDrafts() {
  const forms = useQuoteDrafts();
  const rows = forms.data ?? [];
  if (forms.isPending || forms.error || !rows.length) return null;
  return (
    <section className={s.box} aria-labelledby="pending-forms">
      <header className={s.head}>
        <FilePen aria-hidden className={s.icon} />
        <div>
          <h2 id="pending-forms">Form đang soạn dở ({rows.length})</h2>
          <p>Đã nhập nhưng chưa bấm Tạo báo giá — hệ thống tự lưu, không mất khi đăng xuất hay đổi máy.</p>
        </div>
      </header>
      <ul className={s.list}>
        {rows.map((d) => (
          <li key={d.tourId}>
            <div className={s.text}>
              <Link to={`/tours/${d.tourId}/quotation/new`} className={s.title}>
                {d.tourCode} · {d.tourName}
              </Link>
              <span className={s.meta}>{meta(d)}</span>
            </div>
            <div className={s.actions}>
              <DeleteFormDraft draft={d} />
              <Button size="sm" asChild>
                <Link to={`/tours/${d.tourId}/quotation/new`}>Tiếp tục</Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function meta(d: QuoteDraftSummary) {
  const start = d.payload.startDate ? ` · khởi hành ${formatDate(d.payload.startDate)}` : '';
  return `Lưu lúc ${formatDateTime(d.updatedAt)}${start} · ${d.payload.paying ?? 0}+${d.payload.foc ?? 0} khách`;
}

function DeleteFormDraft({ draft }: { draft: QuoteDraftSummary }) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const { user } = usePermissions();
  const remove = useMutation({
    mutationFn: () => tourQuotationService.removeDraft(String(draft.tourId)),
    onSuccess: () => {
      setOpen(false);
      toast.success(`Đã bỏ form đang soạn của ${draft.tourCode}.`);
      void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id) });
    },
  });
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-danger"
        aria-label={`Bỏ form đang soạn của ${draft.tourCode}`}
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden />
        Bỏ
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => !remove.isPending && setOpen(o)}
        title={`Bỏ form đang soạn của ${draft.tourCode}?`}
        description="Chỉ xoá phần đã nhập trong form; tour vẫn giữ nguyên. Xoá xong không khôi phục được."
        confirmLabel={remove.isPending ? 'Đang xoá…' : 'Bỏ form'}
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.error && (
          <p role="alert" className="text-body text-danger">
            {remove.error.message}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
