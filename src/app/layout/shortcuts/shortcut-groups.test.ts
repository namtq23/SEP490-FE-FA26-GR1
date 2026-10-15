import { describe, expect, it } from 'vitest';
import { screenShortcutGroups, shortcutScreen } from './shortcut-groups';

describe('Bảng phím tắt theo màn', () => {
  it('nhận diện màn theo đường dẫn', () => {
    expect(shortcutScreen('/price-sheets/ps-1')).toBe('matrix-edit');
    expect(shortcutScreen('/price-sheets/new')).toBeNull();
    expect(shortcutScreen('/approvals/ps-1')).toBe('matrix-review');
    expect(shortcutScreen('/quotes/q-1')).toBe('quote');
    expect(shortcutScreen('/quotes/new')).toBeNull();
    expect(shortcutScreen('/suppliers/s-1/surveys/sv-1')).toBe('survey');
    expect(shortcutScreen('/rates')).toBeNull();
  });

  it('chỉ liệt kê phím dùng được với quyền hiện tại', () => {
    const readOnly = screenShortcutGroups('quote', () => false, 'Ctrl');
    expect(readOnly[0].title).toBe('Báo giá');
    expect(readOnly[0].rows.map((r) => r.keys.join(' '))).toEqual(['[ ]']);
    const editor = screenShortcutGroups('quote', () => true, 'Ctrl');
    expect(editor[0].rows.map((r) => r.keys.join(' '))).toEqual(['n', '[ ]', 'Ctrl S']);
    const survey = screenShortcutGroups('survey', () => true, '⌘');
    expect(survey[0].rows[0].keys).toEqual(['1–5']);
    expect(screenShortcutGroups(null, () => true, 'Ctrl')).toEqual([]);
  });
});
