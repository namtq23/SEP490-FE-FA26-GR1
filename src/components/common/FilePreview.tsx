import type { ReactNode } from 'react';
import { FileText, FileX2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFileAvailability } from './use-file-availability';

/**
 * Khung xem tài liệu đã tải lên (PDF/JPG/PNG) — dùng cho cả file scan HĐ và file bảng giá NCC gửi về.
 * Ảnh hiện bằng `<img>`, PDF nhúng `<iframe>` kèm thanh công cụ của trình duyệt.
 */

export interface FilePreviewProps {
  url?: string;
  name: string;
  mimeType?: string;
  /** Hiện khi chưa có URL để xem (vd file dữ liệu mẫu chỉ có metadata). */
  emptyTitle?: string;
  emptyHint?: string;
  className?: string;
}

/** Khung trống dùng chung cho cả "chưa có file" lẫn "file đã bị xoá". */
function EmptyFrame({
  icon,
  title,
  hint,
  className,
  tone,
}: {
  icon: ReactNode;
  title?: string;
  hint?: string;
  className?: string;
  tone?: 'danger';
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={cn(
        'flex flex-1 flex-col items-center justify-center gap-2 bg-sheet p-8 text-center text-ink-3',
        className,
      )}
    >
      {icon}
      <p className={cn('text-table font-medium', tone === 'danger' ? 'text-danger' : 'text-ink-2')}>
        {title}
      </p>
      <p className="max-w-xs text-caption">{hint}</p>
    </div>
  );
}

const isImage = (mimeType?: string) => mimeType === 'image/jpeg' || mimeType === 'image/png';

export function FilePreview({ url, name, mimeType, emptyTitle, emptyHint, className }: FilePreviewProps) {
  const availability = useFileAvailability(url);

  if (!url) {
    return (
      <EmptyFrame
        className={className}
        icon={<FileText aria-hidden className="size-10 text-ink-4" strokeWidth={1.5} />}
        title={emptyTitle}
        hint={emptyHint}
      />
    );
  }

  // File đã bị xoá trên kho lưu trữ (hoặc mất quyền đọc): báo bằng tiếng Việt thay vì
  // nhúng thẳng để trình duyệt hiện JSON lỗi 404 của Cloudinary.
  if (availability === 'missing') {
    return (
      <EmptyFrame
        tone="danger"
        className={className}
        icon={<FileX2 aria-hidden className="size-10 text-danger" strokeWidth={1.5} />}
        title="File không còn tồn tại trên hệ thống"
        hint={`Đường dẫn “${name}” đã bị xoá hoặc không còn quyền đọc trên kho lưu trữ. Tải lại file để cập nhật đường dẫn mới.`}
      />
    );
  }

  if (availability === 'checking') {
    return (
      <EmptyFrame
        className={className}
        icon={<Loader2 aria-hidden className="size-8 animate-spin text-ink-4" strokeWidth={1.5} />}
        title="Đang mở tài liệu…"
        hint="Kiểm tra file trên kho lưu trữ trước khi hiển thị."
      />
    );
  }

  if (isImage(mimeType)) {
    return (
      <div className={cn('flex flex-1 items-center justify-center overflow-auto bg-sheet-2 p-4', className)}>
        <img src={url} alt={name} className="max-h-full max-w-full rounded object-contain shadow" />
      </div>
    );
  }

  return (
    <iframe src={`${url}#toolbar=1`} title={name} className={cn('h-full w-full flex-1 border-0', className)} />
  );
}
