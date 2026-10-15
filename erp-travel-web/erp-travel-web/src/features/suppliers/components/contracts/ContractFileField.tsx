import { FileText, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ContractFile } from '../../services/contract.types';
import { describeContractFile, formatFileSize } from '../../utils/contract-schema';

interface ContractFileFieldProps {
  value: ContractFile | null;
  onChange: (file: ContractFile | null) => void;
  error?: string;
}

/**
 * File scan HĐ: kéo thả hoặc chọn (PDF/ảnh ≤ 20MB). Bản mock chỉ lưu tên, dung lượng, loại — không tải lên máy chủ.
 * Có lối không kéo thả (nút "Chọn file", WCAG 2.5.7).
 */
export function ContractFileField({ value, onChange, error }: ContractFileFieldProps) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const accept = (file: File | undefined) => {
    if (!file) return;
    const result = describeContractFile(file);
    if (typeof result === 'string') setLocalError(result);
    else {
      setLocalError(null);
      onChange(result);
    }
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    accept(e.dataTransfer.files[0]);
  };
  const message = localError ?? error;

  return (
    <div className="grid gap-1.5">
      <span className="text-caption font-semibold text-ink-2">File scan hợp đồng</span>
      {value ? (
        <div className="flex items-center gap-3 rounded-md border border-rule bg-sheet-2 px-3 py-2">
          <FileText aria-hidden className="size-5 text-ink-3" strokeWidth={1.5} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-table font-medium text-ink">{value.name}</span>
            <span className="text-caption text-ink-3">
              {value.pages} trang · {formatFileSize(value.sizeBytes)}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange(null)}
            aria-label={`Bỏ file ${value.name}`}
          >
            <X aria-hidden />
          </Button>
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
          <p className="text-table text-ink-2">Kéo thả file PDF hoặc ảnh vào đây</p>
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            Chọn file
          </Button>
          <p className="text-caption text-ink-3">PDF, JPG, PNG · tối đa 20MB</p>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="sr-only"
            aria-label="Chọn file scan hợp đồng"
            onChange={(e) => {
              accept(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
      {message && <p className="text-caption text-danger">{message}</p>}
    </div>
  );
}
