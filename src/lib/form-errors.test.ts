import { describe, expect, it, vi } from 'vitest';
import { applyServerErrors, hasFieldErrors } from './form-errors';
import { HttpError } from './http-client';

const duplicate = new HttpError(409, 'Mã NCC NCC-1 đã tồn tại', 'CONFLICT', [
  { location: 'body', path: 'code', message: 'Mã NCC NCC-1 đã tồn tại' },
]);

describe('applyServerErrors', () => {
  it('puts a BE field error on the matching form field and focuses it', () => {
    const setError = vi.fn();
    expect(applyServerErrors(setError, duplicate)).toBe(true);
    expect(setError).toHaveBeenCalledWith(
      'code',
      { type: 'server', message: 'Mã NCC NCC-1 đã tồn tại' },
      { shouldFocus: true },
    );
  });

  it('renames BE paths to form fields and focuses only the first one', () => {
    const setError = vi.fn();
    const error = new HttpError(400, 'Dữ liệu gửi lên không hợp lệ', 'VALIDATION_ERROR', [
      { location: 'body', path: 'chineseName', message: 'Quá dài' },
      { location: 'body', path: 'contacts.0.email', message: 'Email sai' },
    ]);
    applyServerErrors(setError, error, { chineseName: 'nameZh', 'contacts.0.email': 'contact.email' });
    expect(setError.mock.calls.map(([field, , opts]) => [field, opts.shouldFocus])).toEqual([
      ['nameZh', true],
      ['contact.email', false],
    ]);
  });

  it('does nothing for errors without field details', () => {
    const setError = vi.fn();
    const plain = new HttpError(409, 'Dữ liệu bị trùng', 'UNIQUE_VIOLATION', { constraint: 'x' });
    expect(applyServerErrors(setError, plain)).toBe(false);
    expect(hasFieldErrors(plain)).toBe(false);
    expect(hasFieldErrors(duplicate)).toBe(true);
    expect(setError).not.toHaveBeenCalled();
  });
});
