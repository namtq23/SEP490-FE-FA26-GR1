// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SavedDraftList } from './SavedDraftList';

const v = { code: 'DIETARY', message: 'Bữa thiếu nhãn chay' } as never;
const drafts = [
  { id: 178, stale: false, violations: [] },
  { id: 176, stale: false, violations: [v, v] },
  { id: 175, stale: true, violations: [v] },
];

describe('SavedDraftList', () => {
  afterEach(cleanup);
  it('hides drafts with hard errors until asked, then labels their error count', () => {
    const onOpen = vi.fn();
    render(<SavedDraftList drafts={drafts} disabled={false} onOpen={onOpen} />);
    expect(screen.getByRole('button', { name: 'Mở nháp #178' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Mở nháp #176/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hiện 2 nháp lỗi' }));
    expect(screen.getByRole('button', { name: 'Mở nháp #176 · 2 lỗi' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mở nháp #175 · Yêu cầu đã sửa · 1 lỗi' }));
    expect(onOpen).toHaveBeenCalledWith(175);
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn 2 nháp lỗi' }));
    expect(screen.queryByRole('button', { name: /Mở nháp #175/ })).toBeNull();
  });
  it('shows no toggle when every draft is usable', () => {
    render(<SavedDraftList drafts={[drafts[0]]} disabled={false} onOpen={() => {}} />);
    expect(screen.queryByRole('button', { name: /nháp lỗi/ })).toBeNull();
  });
});
