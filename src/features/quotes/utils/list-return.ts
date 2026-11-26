/**
 * Issue #113: từ một báo giá quay lại đúng danh sách đang xem (tab, bộ lọc, chế độ xem, trang).
 * Màn danh sách ghi lại URL mỗi lần đổi; nút "Danh sách báo giá" dùng URL đó, chưa có thì về /quotes.
 */
const KEY = 'bbk:quotes:last-list';
const LIST_PATH = '/quotes';

export function rememberQuoteList(search: string): void {
  try {
    sessionStorage.setItem(KEY, `${LIST_PATH}${search}`);
  } catch {
    // Trình duyệt chặn sessionStorage: quay về danh sách mặc định.
  }
}

export function quoteListHref(): string {
  try {
    const saved = sessionStorage.getItem(KEY);
    return saved?.startsWith(LIST_PATH) ? saved : LIST_PATH;
  } catch {
    return LIST_PATH;
  }
}
