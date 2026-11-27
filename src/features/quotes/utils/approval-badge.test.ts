import { describe, expect, it } from 'vitest';
import { APPROVAL_BADGE, APPROVAL_NOTIFICATION_BADGE, needsSellerAction } from './approval-badge';

describe('approval badges', () => {
  it('labels each approval state, nothing for NONE', () => {
    expect(APPROVAL_BADGE.PENDING).toEqual({ label: 'Chờ duyệt', variant: 'gold' });
    expect(APPROVAL_BADGE.APPROVED).toEqual({ label: 'Đã duyệt', variant: 'success' });
    expect(APPROVAL_BADGE.REJECTED).toEqual({ label: 'Bị trả về', variant: 'danger' });
    expect(APPROVAL_BADGE.NONE).toBeUndefined();
  });

  it('maps the three approval notifications to the same badges', () => {
    expect(APPROVAL_NOTIFICATION_BADGE.quotation_approval_requested?.label).toBe('Chờ duyệt');
    expect(APPROVAL_NOTIFICATION_BADGE.quotation_approved?.label).toBe('Đã duyệt');
    expect(APPROVAL_NOTIFICATION_BADGE.quotation_rejected?.label).toBe('Bị trả về');
    expect(APPROVAL_NOTIFICATION_BADGE.quotation_expiring).toBeUndefined();
  });

  it('counts unsent drafts that were approved or returned as needing the seller', () => {
    expect(needsSellerAction({ sentAt: null, approvalStatus: 'APPROVED' })).toBe(true);
    expect(needsSellerAction({ sentAt: null, approvalStatus: 'REJECTED' })).toBe(true);
    expect(needsSellerAction({ sentAt: null, approvalStatus: 'PENDING' })).toBe(false);
    expect(needsSellerAction({ sentAt: null, approvalStatus: 'NONE' })).toBe(false);
    expect(needsSellerAction({ sentAt: '2026-11-24T00:00:00Z', approvalStatus: 'APPROVED' })).toBe(false);
  });
});
