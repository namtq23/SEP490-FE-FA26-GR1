import { toast } from 'sonner';

/**
 * Cloudinary service cho phép tải lên file scan hợp đồng (PDF, JPG, PNG).
 * Đọc cấu hình từ biến môi trường:
 * - VITE_CLOUDINARY_CLOUD_NAME: Tên cloud trên Cloudinary
 * - VITE_CLOUDINARY_UPLOAD_PRESET: Tên unsigned upload preset
 */

export interface CloudinaryUploadResult {
  url: string;
  name: string;
  sizeBytes: number;
  pages: number;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
}

export function getCloudinaryConfig() {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  return {
    cloudName,
    uploadPreset,
    isConfigured: Boolean(cloudName && uploadPreset),
  };
}

/** Thư mục trên Cloudinary theo loại tài liệu — giữ file scan HĐ và bảng giá NCC gửi về tách nhau. */
export const CLOUDINARY_FOLDERS = {
  contract: 'contracts',
  priceSheet: 'price-sheets',
} as const;

export type CloudinaryFolder = (typeof CLOUDINARY_FOLDERS)[keyof typeof CLOUDINARY_FOLDERS];

/**
 * Tải file lên Cloudinary thông qua Unsigned Upload API.
 * Nếu chưa cấu hình biến môi trường Cloudinary, tự động fallback sang URL Blob cục bộ
 * để người dùng vẫn có thể xem trước và thử nghiệm giao diện.
 */
export async function uploadContractToCloudinary(
  file: File,
  folder: CloudinaryFolder = CLOUDINARY_FOLDERS.contract,
): Promise<CloudinaryUploadResult> {
  const { cloudName, uploadPreset, isConfigured } = getCloudinaryConfig();

  const pages = file.type === 'application/pdf' ? Math.max(1, Math.round(file.size / 200_000)) : 1;
  const mimeType = file.type as 'application/pdf' | 'image/jpeg' | 'image/png';

  if (!isConfigured) {
    const objectUrl = URL.createObjectURL(file);
    toast.info('Chưa cấu hình Cloudinary trong .env', {
      description:
        'Đang dùng file xem trước cục bộ. Để lưu trữ vĩnh viễn, vui lòng đặt VITE_CLOUDINARY_CLOUD_NAME và VITE_CLOUDINARY_UPLOAD_PRESET.',
    });
    return {
      url: objectUrl,
      name: file.name,
      sizeBytes: file.size,
      pages,
      mimeType,
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset!);
  formData.append('folder', folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const message = errJson?.error?.message || `Lỗi tải lên (${res.status} ${res.statusText})`;
      throw new Error(message);
    }

    const data = await res.json();
    const secureUrl = data.secure_url || data.url;
    const finalPages = typeof data.pages === 'number' ? data.pages : pages;

    return {
      url: secureUrl,
      name: file.name,
      sizeBytes: file.size,
      pages: finalPages,
      mimeType,
    };
  } catch (error) {
    const err = error as Error;
    toast.error('Tải lên Cloudinary thất bại', {
      description: err.message,
    });
    throw error;
  }
}

/** Đuôi file mặc định tương ứng với từng mimeType hỗ trợ. */
const EXT_BY_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

/**
 * Tải file hợp đồng (PDF hoặc ảnh scan) về máy tính người dùng.
 * Sử dụng Blob URL để tránh trình duyệt chỉ mở trực tiếp trong tab mới khi khác domain.
 * Giữ nguyên đuôi file gốc (pdf/jpg/png) — không cưỡng ép đổi thành .pdf,
 * nếu không file ảnh sẽ bị đổi tên sai (vd "scan.jpg" -> "scan.jpg.pdf") khiến trình duyệt mở lỗi.
 */
export async function downloadContractPdf(url?: string, filename?: string, mimeType?: string) {
  if (!url) {
    toast.warning('Chưa có đường dẫn file để tải về');
    return;
  }

  const fallbackExt = (mimeType && EXT_BY_MIME[mimeType]) || '.pdf';
  const name = filename || `hop-dong${fallbackExt}`;
  // Chỉ thêm đuôi mặc định khi tên chưa có đuôi file nào; giữ nguyên đuôi gốc nếu đã có.
  const cleanName = /\.[a-z0-9]{2,5}$/i.test(name) ? name : `${name}${fallbackExt}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = cleanName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
    toast.success(`Đang tải file: ${cleanName}`);
  } catch {
    // Fallback: Mở đường dẫn trực tiếp hoặc dùng thẻ a thông thường
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = cleanName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}
