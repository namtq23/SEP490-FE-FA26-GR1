/** Tab của khung tài liệu bên phải ma trận giá. */
export type PanelTab = 'contract' | 'sheet-file' | 'documents' | 'history' | 'rules';

/** Mặc định mở tab bảng giá khi đã có file NCC gửi về. */
export const defaultPanelTab = (hasSheetFile: boolean, hasContractFile = false): PanelTab =>
  hasSheetFile ? 'sheet-file' : hasContractFile ? 'contract' : 'documents';

export function availablePanelTab(tab: PanelTab, hasSheetFile: boolean, hasContractFile: boolean): PanelTab {
  if ((tab === 'contract' && !hasContractFile) || (tab === 'sheet-file' && !hasSheetFile))
    return defaultPanelTab(hasSheetFile, hasContractFile);
  return tab;
}
