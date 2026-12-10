import { describe, expect, it } from 'vitest';
import { foldSearch, matchesSearch } from './text-search';

describe('foldSearch', () => {
  it('bỏ dấu và thường hoá', () => {
    expect(foldSearch('Đà Nẵng')).toBe('da nang');
    expect(foldSearch('Khách sạn Biển Ngọc')).toBe('khach san bien ngoc');
  });
});

describe('matchesSearch', () => {
  it('gõ không dấu vẫn khớp chữ có dấu', () => {
    expect(matchesSearch('Khách sạn Biển Ngọc Đà Nẵng', 'da nang')).toBe(true);
    expect(matchesSearch('Khách sạn Biển Ngọc Đà Nẵng', 'khách sạn biển ngọc')).toBe(true);
  });

  it('không khớp khi không chứa', () => {
    expect(matchesSearch('Khách sạn Biển Ngọc', 'furama')).toBe(false);
  });

  it('chuỗi tìm rỗng khớp mọi thứ', () => {
    expect(matchesSearch('bất kỳ', '')).toBe(true);
    expect(matchesSearch('bất kỳ', '   ')).toBe(true);
  });
});
