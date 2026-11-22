import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuotationVersions, type QuotationVersion } from '../../hooks/use-quotation-versions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const labels: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Nháp',
  SENT: 'Đã gửi',
  UNDER_REVIEW: 'Đang xem xét',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Đã lưu trữ',
};

export function QuotationVersions({
  id,
  program = false,
  createVersion,
  applyVersion,
  pending = false,
}: {
  id: number;
  program?: boolean;
  createVersion?: () => void;
  applyVersion?: () => void;
  pending?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const query = useQuotationVersions(id);
  const path = (versionId: number) => `/quotes/${versionId}${program ? '/program' : ''}`;
  if (query.isPending) return <p className="text-sm text-ink-3">Đang tải phiên bản…</p>;
  if (query.error)
    return (
      <div role="alert" className="text-sm">
        Chưa tải được lịch sử phiên bản.{' '}
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  const { versions, appliedVersionId, latestVersionId } = query.data;
  const applied = versions.find((v) => v.id === appliedVersionId);
  const latest = versions.find((v) => v.id === latestVersionId);
  const current = versions.find((v) => v.id === id);
  const hint = (v: QuotationVersion) =>
    [
      labels[v.status] ?? v.status,
      v.id === latestVersionId ? 'mới nhất' : '',
      v.id === appliedVersionId ? 'đang áp dụng' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <section
      aria-label="Phiên bản báo giá"
      className="min-w-0 space-y-3 rounded border border-rule bg-sheet p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex max-w-full min-w-0 flex-wrap items-center gap-2 text-sm">
          Phiên bản đang xem
          <select
            value={id}
            onChange={(event) => void navigate(path(Number(event.target.value)))}
            className="w-full max-w-full min-w-0 rounded border border-rule bg-sheet px-3 py-2 sm:w-auto"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id} disabled={v.status === 'ARCHIVED'}>
                v{v.versionNumber} · {hint(v)}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Lịch sử ({versions.length})
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={versions.length < 2}
          onClick={() => void navigate('/quotes/' + id + '/compare' + (program ? '?from=program' : ''))}
        >
          So sánh phiên bản
        </Button>
        {createVersion && (
          <Button variant="outline" size="sm" disabled={pending} onClick={createVersion}>
            Tạo phiên bản mới
          </Button>
        )}
        {latest && latest.id !== id && latest.status !== 'ARCHIVED' && (
          <Link className="text-sm text-primary hover:underline" to={path(latest.id)}>
            Mở bản mới nhất v{latest.versionNumber} →
          </Link>
        )}
        {applyVersion && current?.status === 'CONFIRMED' && appliedVersionId !== id && (
          <Button size="sm" disabled={pending} onClick={applyVersion}>
            Dùng lại phiên bản này
          </Button>
        )}
      </div>
      <p className="text-sm text-ink-3">
        {applied
          ? `Đang áp dụng v${applied.versionNumber}. Các bản Nháp hoặc Đã gửi chưa thay thế bản này.`
          : 'Chưa có phiên bản đang áp dụng.'}
      </p>
      {latestVersionId !== id && (
        <p className="text-sm text-ink-3">
          Đây là phiên bản cũ. Có thể chọn trực tiếp một bản đã xác nhận làm bản đang áp dụng. Chỉ tạo phiên
          bản mới khi cần thay đổi nội dung.
        </p>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Lịch sử phiên bản báo giá</DialogTitle>
            <DialogDescription>
              Mỗi phiên bản giữ dữ liệu và trạng thái riêng. Lưu nháp không tạo phiên bản mới.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[65vh] space-y-3 overflow-y-auto">
            {versions.map((v) => (
              <article key={v.id} className="space-y-2 rounded border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    v{v.versionNumber} · {hint(v)}
                  </strong>
                  {v.status !== 'ARCHIVED' && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={path(v.id)} onClick={() => setOpen(false)}>
                        {v.id === id ? 'Đang xem' : 'Xem phiên bản'}
                      </Link>
                    </Button>
                  )}
                </div>
                <p className="text-sm text-ink-3">
                  {v.createdByName} · {new Date(v.createdAt).toLocaleString('vi-VN')}
                </p>
                <p className="text-sm break-words whitespace-pre-wrap">
                  <strong>Lý do tạo phiên bản: </strong>
                  {v.versionReason?.trim() || 'Chưa ghi lý do'}
                </p>
                <p className="text-sm">
                  Tổng bán: {new Intl.NumberFormat('vi-VN').format(v.totalAmount)} {v.currencyCode}
                </p>
              </article>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
