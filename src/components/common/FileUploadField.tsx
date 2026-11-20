import { Download, Eye, FileText, FileX2, Loader2, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  CLOUDINARY_FOLDERS,
  downloadContractPdf,
  uploadContractToCloudinary,
  type CloudinaryFolder,
} from '@/lib/cloudinary';
import { formatFileSize } from '@/lib/format';
import { useFileAvailability } from './use-file-availability';
import { cn } from '@/lib/utils';

/** Metadata file đã tải lên — khớp cả `ContractFile` (HĐ) và `SheetFile` (bảng giá). */
export interface UploadedFile {
  name: string;
  sizeBytes: number;
  pages: number;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  url?: string;
}

/** Nhãn hiển thị theo loại tài liệu — phần duy nhất khác nhau giữa file HĐ và file bảng giá. */
export interface FileUploadCopy {
  /** Nhãn trên cùng, vd "File scan hợp đồng (Cloudinary)". */
  label: string;
  /** Dòng gợi ý trong khung kéo thả. */
  dropHint: string;
  /** Nhãn nút xem trước khi đã có file. */
  previewLabel?: string;
  /** Mô tả cho aria-label của ô chọn file. */
  pickerLabel: string;
}

interface FileUploadFieldProps {
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  copy: FileUploadCopy;
  /** Thư mục Cloudinary (contracts / price-sheets). */
  folder?: CloudinaryFolder;
  error?: string;
  onPreview?: () => void;
  showPreviewActive?: boolean;
  /** Khoá khi tài liệu không còn sửa được (vd bảng giá đã gửi duyệt). */
  disabled?: boolean;
  /** Bật khi đang lưu link lên server, để chặn bấm tiếp. */
  saving?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
}

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/**
 * Ô tải tài liệu lên Cloudinary (PDF/JPG/PNG ≤ 20MB): kéo thả hoặc chọn file,
 * hiện tên/dung lượng kèm nút xem trước, tải về, xoá. Dùng chung cho file scan HĐ
 * và file bảng giá NCC gửi về — chỉ khác phần `copy` và `folder`.
 */
export function FileUploadField({
  value,
  onChange,
  copy,
  folder = CLOUDINARY_FOLDERS.contract,
  error,
  onPreview,
  showPreviewActive,
  disabled,
  saving,
  onUploadingChange,
}: FileUploadFieldProps) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const busy = uploading || saving;
  // File đã bị xoá trên Cloudinary nhưng đường dẫn còn trong DB — báo ngay ở dòng tên file.
  const missing = useFileAvailability(value?.url) === 'missing';

  const handleUpload = async (file: File | undefined) => {
    if (!file || disabled) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setLocalError('Chỉ nhận file PDF hoặc ảnh JPG/PNG');
      return;
    }

    if (file.size > MAX_BYTES) {
      setLocalError('File tối đa 20MB');
      return;
    }

    setLocalError(null);
    setUploading(true);
    onUploadingChange?.(true);

    try {
      onChange(await uploadContractToCloudinary(file, folder));
      onPreview?.();
    } catch (err) {
      const e = err as Error;
      setLocalError(e.message || 'Lỗi khi tải file lên Cloudinary');
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    if (!busy) void handleUpload(e.dataTransfer.files[0]);
  };

  const message = localError ?? error;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-caption font-semibold text-ink-2">{copy.label}</span>
        {value && onPreview && copy.previewLabel && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onPreview}
            className={cn(
              'h-6 px-2 text-caption text-primary',
              showPreviewActive && 'bg-primary-wash font-semibold',
            )}
          >
            <Eye aria-hidden className="size-3.5" />
            {showPreviewActive ? 'Đang mở xem' : copy.previewLabel}
          </Button>
        )}
      </div>

      {busy ? (
        <div className="flex items-center justify-center gap-3 rounded-md border border-rule bg-sheet-2 px-4 py-6">
          <Loader2 aria-hidden className="size-5 animate-spin text-primary" />
          <div className="flex flex-col">
            <span className="text-table font-medium text-ink">
              {uploading ? 'Đang tải file lên Cloudinary…' : 'Đang lưu…'}
            </span>
            <span className="text-caption text-ink-3">Vui lòng chờ trong giây lát</span>
          </div>
        </div>
      ) : value ? (
        <div
          className={cn(
            'flex items-center gap-3 rounded-md border bg-sheet-2 px-3 py-2',
            missing ? 'border-danger' : 'border-rule',
          )}
        >
          <button
            type="button"
            onClick={onPreview}
            disabled={!onPreview}
            className="group flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-hidden"
            title={onPreview ? `Bấm để xem ${copy.pickerLabel}` : undefined}
          >
            {missing ? (
              <FileX2 aria-hidden className="size-5 shrink-0 text-danger" strokeWidth={1.75} />
            ) : (
              <FileText
                aria-hidden
                className="size-5 shrink-0 text-gold transition-transform group-hover:scale-110"
                strokeWidth={1.75}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-table font-medium text-ink transition-colors group-hover:text-primary">
                {value.name}
              </span>
              {missing ? (
                <span role="alert" className="text-caption text-danger">
                  File không còn tồn tại trên hệ thống — tải lại để cập nhật đường dẫn.
                </span>
              ) : (
                <span className="text-caption text-ink-3">
                  {value.pages} trang {value.sizeBytes > 0 ? `· ${formatFileSize(value.sizeBytes)}` : ''}
                </span>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1">
            {onPreview && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onPreview}
                aria-label={`Xem trước file ${value.name}`}
              >
                <Eye aria-hidden className="size-4 text-ink-2" />
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => downloadContractPdf(value.url, value.name, value.mimeType)}
              disabled={missing}
              aria-label={`Tải về file ${value.name}`}
              title={missing ? 'File không còn trên kho lưu trữ' : 'Tải file về máy'}
            >
              <Download aria-hidden className="size-4 text-ink-2" />
            </Button>

            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onChange(null)}
                aria-label={`Bỏ file ${value.name}`}
                title="Xoá file"
              >
                <X aria-hidden className="size-4 text-danger" />
              </Button>
            )}
          </div>
        </div>
      ) : disabled ? (
        <p className="rounded-xl border border-dashed border-rule-strong bg-sheet px-4 py-6 text-center text-caption text-ink-3 shadow-card">
          Chưa có file — tài liệu đang khoá nên không gắn thêm được.
        </p>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center gap-2 rounded-md border border-dashed px-4 py-6 text-center transition-colors',
            over ? 'border-primary bg-primary-wash' : 'border-rule-strong bg-sheet',
            message && 'border-danger',
          )}
        >
          <Upload aria-hidden className="size-6 text-ink-3" strokeWidth={1.5} />
          <p className="text-table text-ink-2">{copy.dropHint}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            Chọn file từ máy tính
          </Button>
          <p className="text-caption text-ink-3">PDF, JPG, PNG · Tự động lưu lên Cloudinary</p>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            aria-label={`Chọn file ${copy.pickerLabel}`}
            onChange={(e) => {
              void handleUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
      {message && <p className="text-caption text-danger">{message}</p>}
    </div>
  );
}
