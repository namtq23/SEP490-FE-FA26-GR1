import { FilePreview } from '@/components/common/FilePreview';
import { FileUploadField } from '@/components/common/FileUploadField';
import { CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import type { SheetFile } from '../../services/price-sheet.types';

interface SheetFilePaneProps {
  kind?: 'contract' | 'sheet-file';
  uploadOnly?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
  file?: SheetFile;
  /** Bảng giá còn sửa được → cho gắn/bỏ file. */
  editable: boolean;
  saving: boolean;
  onSave: (file: SheetFile | null) => void;
}

/**
 * Tab "Bảng giá NCC gửi": ô tải file (Cloudinary, thư mục `price-sheets`) và khung xem
 * PDF/ảnh ngay cạnh ma trận để người nhập gõ giá theo đúng bản NCC gửi về.
 */
export function SheetFilePane({
  file,
  editable,
  saving,
  onSave,
  kind = 'sheet-file',
  uploadOnly = false,
  onUploadingChange,
}: SheetFilePaneProps) {
  const contract = kind === 'contract';
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {editable && (
        <div className="shrink-0 px-3 pt-3">
          <FileUploadField
            value={file ?? null}
            onChange={onSave}
            folder={contract ? CLOUDINARY_FOLDERS.contract : CLOUDINARY_FOLDERS.priceSheet}
            disabled={!editable}
            saving={saving}
            onUploadingChange={onUploadingChange}
            copy={{
              label: contract ? 'Hợp đồng (không bắt buộc)' : 'Bảng giá NCC (không bắt buộc)',
              dropHint: `Kéo thả PDF hoặc ảnh ${contract ? 'hợp đồng' : 'bảng giá nhà cung cấp gửi'} vào đây`,
              pickerLabel: contract ? 'hợp đồng' : 'bảng giá nhà cung cấp gửi về',
            }}
          />
        </div>
      )}
      {!uploadOnly && (
        <div className="bg-white flex min-h-0 flex-1 flex-col overflow-hidden border-t border-rule">
          <FilePreview
            url={file?.url}
            name={file?.name ?? 'bang-gia'}
            mimeType={file?.mimeType}
            emptyTitle={contract ? 'Chưa có file hợp đồng' : 'Chưa có file bảng giá'}
            emptyHint="Tải file nhà cung cấp gửi về để xem song song với ma trận giá khi nhập."
          />
        </div>
      )}
    </div>
  );
}
