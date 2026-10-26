/** Tab của khung tài liệu bên phải ma trận giá. */
export type PanelTab = 'contract' | 'sheet-file' | 'history' | 'rules';

/** Mặc định mở tab bảng giá khi đã có file NCC gửi về. */
export const defaultPanelTab = (hasSheetFile: boolean): PanelTab =>
  hasSheetFile ? 'sheet-file' : 'contract';
