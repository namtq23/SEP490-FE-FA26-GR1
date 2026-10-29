import { FilePreview } from '@/components/common/FilePreview';
import { FileUploadField } from '@/components/common/FileUploadField';
import { CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import type { SheetFile } from '../../services/price-sheet.types';

interface SheetFilePaneProps {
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
export function SheetFilePane({ file, editable, saving, onSave }: SheetFilePaneProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="shrink-0 px-3 pt-3">
        <FileUploadField
          value={file ?? null}
          onChange={onSave}
          folder={CLOUDINARY_FOLDERS.priceSheet}
          disabled={!editable}
          saving={saving}
          copy={{
            label: 'Bảng giá nhà cung cấp gửi về (Cloudinary)',
            dropHint: 'Kéo thả file bảng giá khách sạn gửi (PDF/ảnh) vào đây',
            pickerLabel: 'bảng giá nhà cung cấp gửi về',
          }}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-rule bg-white">
        <FilePreview
          url={file?.url}
          name={file?.name ?? 'bang-gia'}
          mimeType={file?.mimeType}
          emptyTitle="Chưa có file bảng giá"
          emptyHint="Tải file nhà cung cấp gửi về để xem song song với ma trận giá khi nhập."
        />
      </div>
    </div>
  );
}
