import { isPlaceholderText } from '../../utils/user-utils';

/** "Chưa có vai trò" / "Chưa xếp bộ phận" in nghiêng, mờ — phân biệt với dữ liệu thật (issue #40). */
export function PlaceholderAware({ text }: { text: string }) {
  return <div className={isPlaceholderText(text) ? 'text-ink-3 italic' : undefined}>{text}</div>;
}
