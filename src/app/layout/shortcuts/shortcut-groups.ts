import type { Permission } from '@/lib/permissions';

export interface ShortcutRow {
  keys: string[];
  /** combo = bấm cùng lúc · sequence = lần lượt · any = một trong các phím. */
  mode: 'combo' | 'sequence' | 'any';
  label: string;
}

export interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

const combo = (label: string, ...keys: string[]): ShortcutRow => ({ keys, mode: 'combo', label });
const any = (label: string, ...keys: string[]): ShortcutRow => ({ keys, mode: 'any', label });

/** Màn có phím riêng (EXPERIENCE › ShortcutsDialog: Toàn cục · Ma trận · Báo giá · Khảo sát). */
export type ShortcutScreen = 'matrix-edit' | 'matrix-review' | 'quote' | 'survey' | null;

export function shortcutScreen(pathname: string): ShortcutScreen {
  if (/^\/price-sheets\/(?!new$)[^/]+$/.test(pathname)) return 'matrix-edit';
  if (/^\/approvals\/[^/]+$/.test(pathname)) return 'matrix-review';
  if (/^\/quotes\/(?!new$)[^/]+$/.test(pathname)) return 'quote';
  if (/^\/suppliers\/[^/]+\/surveys\/[^/]+$/.test(pathname)) return 'survey';
  return null;
}

/**
 * Nhóm phím của màn đang mở, chỉ gồm phím người dùng dùng được với quyền hiện tại
 * (vd không có quyền sửa bảng giá thì không liệt kê phím sửa ô).
 */
export function screenShortcutGroups(
  screen: ShortcutScreen,
  can: (p: Permission) => boolean,
  mod: string,
): ShortcutGroup[] {
  if (screen === 'matrix-edit' || screen === 'matrix-review') {
    const edit = screen === 'matrix-edit' && can('price_sheets.edit');
    const rows: ShortcutRow[] = [
      any('Di chuyển giữa các ô', '←', '↑', '↓', '→'),
      combo('Chọn vùng (Σ ở thanh dưới)', 'Shift', '←/↑/↓/→'),
      combo('Chọn cả bảng', mod, 'A'),
      combo('Sang ô kế / ô trước', 'Tab'),
      combo('Chi tiết ô', 'Shift', 'Enter'),
      ...(edit
        ? [
            combo('Sửa giá NET tại chỗ (hoặc gõ số)', 'Enter'),
            combo('Dán khối từ Excel (xem diff trước khi áp)', mod, 'V'),
            combo('Lưu nháp', mod, 'S'),
          ]
        : []),
      combo('Chép vùng chọn dạng bảng', mod, 'C'),
      combo('Huỷ sửa / thu vùng chọn', 'Esc'),
      combo('Thu gọn / mở khung PDF', 'Alt', 'P'),
      combo('Đổi rộng khung PDF', 'Alt', '←/→'),
      ...(screen === 'matrix-review' && can('approvals.approve')
        ? [combo('Gắn / bỏ ô khi Panel trả về đang mở', 'Space')]
        : []),
    ];
    return [{ title: 'Ma trận', rows }];
  }
  if (screen === 'quote') {
    const edit = can('quotes.edit');
    return [
      {
        title: 'Báo giá',
        rows: [
          ...(edit ? [combo('Thêm dịch vụ vào ngày đang chọn', 'n')] : []),
          any('Ngày trước / ngày sau', '[', ']'),
          ...(edit ? [combo('Lưu nháp', mod, 'S')] : []),
        ],
      },
    ];
  }
  if (screen === 'survey') {
    const edit = can('surveys.edit');
    return [
      {
        title: 'Khảo sát',
        rows: [
          ...(edit ? [combo('Chấm điểm tiêu chí đang chọn', '1–5'), any('Tăng / giảm điểm', '←', '→')] : []),
          any('Tiêu chí trước / sau', '↑', '↓'),
          ...(edit ? [combo('Lưu nháp', mod, 'S')] : []),
        ],
      },
    ];
  }
  return [];
}
