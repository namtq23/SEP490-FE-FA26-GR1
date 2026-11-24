import { describe, expect, it } from 'vitest';
import { emailDraftError, emptyEmailDraft, toEmailInput } from './email-draft';

describe('email draft (UC-Q09)', () => {
  it('requires a valid recipient and valid CC addresses', () => {
    expect(emailDraftError(emptyEmailDraft)).toBe('Nhập email người nhận hợp lệ.');
    expect(emailDraftError({ ...emptyEmailDraft, to: 'a@b.co', cc: 'x@y.co, bad' })).toBe(
      'Email CC không hợp lệ: bad',
    );
    expect(emailDraftError({ ...emptyEmailDraft, to: ' a@b.co ', cc: 'x@y.co; z@y.co' })).toBeNull();
  });

  it('builds the request body: trims, splits CC, drops an empty message', () => {
    expect(toEmailInput({ to: ' a@b.co ', cc: 'x@y.co;  z@y.co ', language: 'en', message: '  ' })).toEqual({
      to: 'a@b.co',
      cc: ['x@y.co', 'z@y.co'],
      language: 'en',
      message: undefined,
    });
  });
});
