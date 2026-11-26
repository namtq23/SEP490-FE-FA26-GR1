import { describe, expect, it } from 'vitest';
import { GROUP_BOARD_COLUMNS, groupActions, isGroupClosed, showsFeedback } from './group-status';

describe('group-status', () => {
  it('đi đúng thứ tự Chuẩn bị → Đang chạy → Chờ feedback → Hoàn tất', () => {
    expect(groupActions('PREPARING', false)[0]).toMatchObject({ to: 'RUNNING', reason: 'none' });
    expect(groupActions('RUNNING', false)[0]).toMatchObject({ to: 'AWAITING_FEEDBACK', reason: 'none' });
    expect(groupActions('AWAITING_FEEDBACK', false)[0]).toMatchObject({ to: 'DONE' });
  });

  it('hoàn tất bắt buộc lý do khi chưa có feedback, tuỳ chọn khi đã có', () => {
    expect(groupActions('AWAITING_FEEDBACK', false)[0]!.reason).toBe('required');
    expect(groupActions('AWAITING_FEEDBACK', true)[0]!.reason).toBe('optional');
  });

  it('huỷ được ở mọi bước chưa xong, luôn kèm lý do', () => {
    for (const s of ['PREPARING', 'RUNNING', 'AWAITING_FEEDBACK'] as const)
      expect(groupActions(s, false)).toContainEqual(
        expect.objectContaining({ to: 'CANCELLED', reason: 'required', destructive: true }),
      );
    expect(groupActions('DONE', true).some((a) => a.to === 'CANCELLED')).toBe(false);
  });

  it('hoàn tất chỉ mở lại về Chờ feedback (có lý do); huỷ là trạng thái cuối', () => {
    expect(groupActions('DONE', true)).toEqual([
      expect.objectContaining({ to: 'AWAITING_FEEDBACK', reason: 'required' }),
    ]);
    expect(groupActions('CANCELLED', true)).toEqual([]);
  });

  it('đánh dấu đoàn đóng và nơi hiện feedback', () => {
    expect(isGroupClosed('DONE')).toBe(true);
    expect(isGroupClosed('CANCELLED')).toBe(true);
    expect(isGroupClosed('RUNNING')).toBe(false);
    expect(showsFeedback('AWAITING_FEEDBACK')).toBe(true);
    expect(showsFeedback('PREPARING')).toBe(false);
    expect(GROUP_BOARD_COLUMNS).toHaveLength(5);
  });
});
