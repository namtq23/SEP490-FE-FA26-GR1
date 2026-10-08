import type { Id, ISODate, ServiceType } from '@/types/common';
import type { RateEntry } from '../../services/rate.types';

/** Ngữ cảnh lọc sẵn của bộ chọn giá (ngày đang chọn trong báo giá). */
export interface RatePickerContext {
  /** Ngày sử dụng — hiệu lực (Còn hiệu lực / Sắp áp dụng / Hết hiệu lực) tính theo ngày này. */
  date: ISODate;
  /** Khu vực của ngày (chip bỏ được để nới lọc). */
  regionId?: Id;
  /** Phân khúc của báo giá (chip bỏ được). */
  segmentId?: Id;
  /** Loại dịch vụ cho phép; 1 loại → chọn sẵn. Bỏ trống = mọi loại. */
  types?: ServiceType[];
}

export interface RatePickerProps {
  context: RatePickerContext;
  /** Bấm nút chính với các ô đã chọn (RateEntry có cellId, NET, tiền tệ, hiệu lực…). */
  onAdd: (entries: RateEntry[]) => void;
  /** Nhãn nút chính, vd "Thêm vào Ngày 3". */
  addLabel?: string;
  /** Tỷ giá quy đổi tham khảo (mặc định 26.000). */
  exchangeRate?: number;
  onCancel?: () => void;
}
