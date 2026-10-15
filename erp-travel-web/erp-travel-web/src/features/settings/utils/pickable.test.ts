import { describe, expect, it } from 'vitest';
import { pickable } from './pickable';

const items = [
  { id: 'a', name: 'Đông Á' },
  { id: 'b', name: 'Châu Âu', disabled: true },
  { id: 'c', name: 'Nội địa', disabled: false },
];

describe('pickable', () => {
  it('ẩn mục Đã tắt', () => {
    expect(pickable(items).map((i) => i.id)).toEqual(['a', 'c']);
  });
  it('giữ mục Đã tắt đang được chọn sẵn', () => {
    expect(pickable(items, 'b').map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(pickable(items, ['b']).map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });
  it('chưa có dữ liệu → rỗng', () => {
    expect(pickable(undefined)).toEqual([]);
  });
});
