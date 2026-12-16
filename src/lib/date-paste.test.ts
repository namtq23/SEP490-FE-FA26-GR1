import { describe, expect, it, vi } from 'vitest';
import type { ClipboardEvent } from 'react';
import { onDatePaste, parsePastedDate } from './date-paste';

describe('parsePastedDate', () => {
  it.each([
    ['12/04/2027', '2027-04-12'],
    ['12/4/2027', '2027-04-12'],
    ['2/4/2027', '2027-04-02'],
    ['12-04-2027', '2027-04-12'],
    ['12.04.2027', '2027-04-12'],
    ['  12/04/2027\n', '2027-04-12'],
    ['12/04/27', '2027-04-12'],
    ['2027-04-12', '2027-04-12'],
    ['2027/4/12', '2027-04-12'],
    ['29/02/2028', '2028-02-29'],
  ])('reads %j as day-first', (text, expected) => {
    expect(parsePastedDate(text)).toBe(expected);
  });

  it.each(['31/02/2027', '12/13/2027', '00/04/2027', '29/02/2027', 'ngày 12/04/2027', 'abc', ''])(
    'rejects %j',
    (text) => {
      expect(parsePastedDate(text)).toBeNull();
    },
  );
});

function pasteEvent(text: string) {
  const preventDefault = vi.fn();
  const event = {
    clipboardData: { getData: () => text },
    preventDefault,
  } as unknown as ClipboardEvent<HTMLInputElement>;
  return { event, preventDefault };
}

describe('onDatePaste', () => {
  it('applies a pasted date and stops the browser default', () => {
    const apply = vi.fn();
    const { event, preventDefault } = pasteEvent('12/04/2027');
    onDatePaste(apply)(event);
    expect(apply).toHaveBeenCalledWith('2027-04-12');
    expect(preventDefault).toHaveBeenCalled();
  });

  it('leaves non-date text to the browser', () => {
    const apply = vi.fn();
    const { event, preventDefault } = pasteEvent('hello');
    onDatePaste(apply)(event);
    expect(apply).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
