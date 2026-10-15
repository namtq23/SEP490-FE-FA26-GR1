import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('giữ cỡ chữ token khi đi cùng màu chữ token', () => {
    expect(cn('text-caption text-ink-3')).toBe('text-caption text-ink-3');
    expect(cn('text-label', 'text-danger')).toBe('text-label text-danger');
  });

  it('cỡ chữ token sau thay cỡ chữ trước, màu thay màu', () => {
    expect(cn('text-sm text-muted-foreground', 'text-caption text-ink-3')).toBe('text-caption text-ink-3');
    expect(cn('text-body', 'text-figure-lg')).toBe('text-figure-lg');
  });

  it('token kích thước drawer thay được max-w-sm', () => {
    expect(cn('w-3/4 sm:max-w-sm', 'sm:max-w-drawer')).toBe('w-3/4 sm:max-w-drawer');
    expect(cn('w-sidebar', 'w-sidebar-collapsed')).toBe('w-sidebar-collapsed');
  });
});
