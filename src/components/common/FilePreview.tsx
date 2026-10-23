import { FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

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

const isImage = (mimeType?: string) => mimeType === 'image/jpeg' || mimeType === 'image/png';

export function FilePreview({ url, name, mimeType, emptyTitle, emptyHint, className }: FilePreviewProps) {
  if (!url) {
    return (
      <div
        className={cn(
          'flex flex-1 flex-col items-center justify-center gap-2 bg-sheet p-8 text-center text-ink-3',
          className,
        )}
      >
        <FileText aria-hidden className="size-10 text-ink-4" strokeWidth={1.5} />
        <p className="text-table font-medium text-ink-2">{emptyTitle}</p>
        <p className="max-w-xs text-caption">{emptyHint}</p>
      </div>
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
