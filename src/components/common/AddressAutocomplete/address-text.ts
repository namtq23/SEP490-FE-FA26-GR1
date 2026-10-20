export interface AddressOption {
  label: string;
  description: string | null;
  /** Mã quốc gia của địa chỉ (vd VN). */
  countryCode: string;
  placeId: string;
  /** Khu vực (id trong danh mục) của địa chỉ — để tự điền ô Khu vực. */
  countryId?: string;
}

/** Địa chỉ đầy đủ của gợi ý: "Tên, mô tả" (bỏ lặp khi mô tả đã bắt đầu bằng tên). */
export const addressText = (o: AddressOption) =>
  o.description?.startsWith(o.label) ? o.description : [o.label, o.description].filter(Boolean).join(', ');
