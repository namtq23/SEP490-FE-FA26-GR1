import { Download, Eye, FileText, Loader2, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { downloadContractPdf, uploadContractToCloudinary } from '@/lib/cloudinary';
import { cn } from '@/lib/utils';
import type { ContractFile } from '../../services/contract.types';
import { formatFileSize } from '../../utils/contract-schema';

interface ContractFileFieldProps {
  value: ContractFile | null;
  onChange: (file: ContractFile | null) => void;
  error?: string;
  onPreview?: () => void;
  showPreviewActive?: boolean;
}

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/**
 * File scan HĐ: Kéo thả hoặc chọn file (PDF/ảnh ≤ 20MB).
 * Tự động tải lên Cloudinary và lưu link bảo mật. Hỗ trợ xem trước và tải file về máy.
 */
export function ContractFileField({
  value,
  onChange,
  error,
  onPreview,
  showPreviewActive,
}: ContractFileFieldProps) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;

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

    try {
      const result = await uploadContractToCloudinary(file);
      onChange(result);
      if (onPreview) {
        onPreview();
      }
    } catch (err) {
      const e = err as Error;
      setLocalError(e.message || 'Lỗi khi tải file lên Cloudinary');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    if (!uploading) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const message = localError ?? error;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-caption font-semibold text-ink-2">File scan hợp đồng (Cloudinary)</span>
        {value && onPreview && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onPreview}
            className={cn('h-6 px-2 text-caption text-primary', showPreviewActive && 'bg-primary-wash font-semibold')}
          >
            <Eye aria-hidden className="size-3.5" />
            {showPreviewActive ? 'Đang mở xem' : 'Xem trên sidebar'}
          </Button>
        )}
      </div>

      {uploading ? (
        <div className="flex items-center justify-center gap-3 rounded-md border border-rule bg-sheet-2 px-4 py-6">
          <Loader2 aria-hidden className="size-5 animate-spin text-primary" />
          <div className="flex flex-col">
            <span className="text-table font-medium text-ink">Đang tải file lên Cloudinary…</span>
            <span className="text-caption text-ink-3">Vui lòng chờ trong giây lát</span>
          </div>
        </div>
      ) : value ? (
        <div className="flex items-center gap-3 rounded-md border border-rule bg-sheet-2 px-3 py-2">
          <button
            type="button"
            onClick={onPreview}
            className="group flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-hidden"
            title="Bấm để xem hợp đồng trên sidebar"
          >
            <FileText
              aria-hidden
              className="size-5 shrink-0 text-gold transition-transform group-hover:scale-110"
              strokeWidth={1.75}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-table font-medium text-ink group-hover:text-primary transition-colors">
                {value.name}
              </span>
              <span className="text-caption text-ink-3">
                {value.pages} trang {value.sizeBytes > 0 ? `· ${formatFileSize(value.sizeBytes)}` : ''}
              </span>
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
                title="Xem hợp đồng"
              >
                <Eye aria-hidden className="size-4 text-ink-2" />
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => downloadContractPdf(value.url, value.name, value.mimeType)}
              aria-label={`Tải về file ${value.name}`}
              title="Tải file PDF về máy"
            >
              <Download aria-hidden className="size-4 text-ink-2" />
            </Button>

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
          </div>
        </div>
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
          <p className="text-table text-ink-2">Kéo thả file PDF hoặc ảnh hợp đồng vào đây</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => input.current?.click()}
            disabled={uploading}
          >
            Chọn file từ máy tính
          </Button>
          <p className="text-caption text-ink-3">PDF, JPG, PNG · Tự động lưu lên Cloudinary</p>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            aria-label="Chọn file scan hợp đồng"
            onChange={(e) => {
              handleUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
      {message && <p className="text-caption text-danger">{message}</p>}
    </div>
  );
}
