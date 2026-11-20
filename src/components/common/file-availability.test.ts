import { describe, expect, it } from 'vitest';
import { availabilityFromStatus, shouldProbe } from './file-availability';

describe('shouldProbe', () => {
  it('chỉ kiểm tra file trên kho ngoài, bỏ qua bản xem trước cục bộ', () => {
    expect(shouldProbe('https://res.cloudinary.com/demo/hd.pdf')).toBe(true);
    expect(shouldProbe('http://localhost/hd.pdf')).toBe(true);
    expect(shouldProbe('blob:http://localhost/abc')).toBe(false);
    expect(shouldProbe(undefined)).toBe(false);
  });
});

describe('availabilityFromStatus', () => {
  it('coi 404/410 là file đã bị xoá', () => {
    expect(availabilityFromStatus(404)).toBe('missing');
    expect(availabilityFromStatus(410)).toBe('missing');
  });
  it('coi 401/403 là không còn quyền đọc', () => {
    expect(availabilityFromStatus(401)).toBe('missing');
    expect(availabilityFromStatus(403)).toBe('missing');
  });
  it('2xx/3xx là còn mở được', () => {
    expect(availabilityFromStatus(200)).toBe('available');
    expect(availabilityFromStatus(302)).toBe('available');
  });
  it('lỗi máy chủ thì chưa kết luận, vẫn thử nhúng', () => {
    expect(availabilityFromStatus(500)).toBe('unknown');
  });
});
