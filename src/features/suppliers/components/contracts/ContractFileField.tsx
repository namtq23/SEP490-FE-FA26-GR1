import { FileUploadField } from '@/components/common/FileUploadField';
import { CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import type { ContractFile } from '../../services/contract.types';

interface ContractFileFieldProps {
  value: ContractFile | null;
  onChange: (file: ContractFile | null) => void;
  error?: string;
  onPreview?: () => void;
  showPreviewActive?: boolean;
}

/** File scan HĐ: `FileUploadField` với nhãn hợp đồng, lưu vào thư mục `contracts` trên Cloudinary. */
export function ContractFileField(p: ContractFileFieldProps) {
  return (
    <FileUploadField
      value={p.value}
      onChange={p.onChange}
      folder={CLOUDINARY_FOLDERS.contract}
      copy={{
        label: 'File scan hợp đồng (Cloudinary)',
        dropHint: 'Kéo thả file PDF hoặc ảnh hợp đồng vào đây',
        previewLabel: 'Xem trên sidebar',
        pickerLabel: 'scan hợp đồng',
      }}
      error={p.error}
      onPreview={p.onPreview}
      showPreviewActive={p.showPreviewActive}
    />
  );
}
