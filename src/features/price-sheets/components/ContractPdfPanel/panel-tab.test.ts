import { describe, expect, it } from 'vitest';
import { availablePanelTab, defaultPanelTab } from './panel-tab';

describe('Tài liệu độc lập cạnh ma trận', () => {
  it('chỉ có bảng giá thì không mở hợp đồng minh họa', () => {
    expect(defaultPanelTab(true, false)).toBe('sheet-file');
    expect(availablePanelTab('contract', true, false)).toBe('sheet-file');
  });
  it('chỉ có hợp đồng thì mở hợp đồng; cả hai ưu tiên bảng giá', () => {
    expect(defaultPanelTab(false, true)).toBe('contract');
    expect(defaultPanelTab(true, true)).toBe('sheet-file');
  });
  it('gỡ file đang xem thì chuyển sang tài liệu còn lại hoặc ô thêm file', () => {
    expect(availablePanelTab('sheet-file', false, true)).toBe('contract');
    expect(availablePanelTab('contract', false, false)).toBe('documents');
  });
  it('không tự chuyển khỏi lịch sử/quy tắc khi file thay đổi', () => {
    expect(availablePanelTab('history', false, false)).toBe('history');
    expect(availablePanelTab('rules', true, true)).toBe('rules');
  });
});
