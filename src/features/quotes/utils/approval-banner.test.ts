import { describe, expect, it } from 'vitest';
import { canApproveQuotation, canSendQuotationDirect } from '@/lib/permissions';
import { approvalBannerConfig } from './approval-banner';

const seller = { id: '2', role: 'seller' as const };
const director = { id: '7', role: 'department_head' as const };

describe('quotation approval rights', () => {
  it('follows BE permission codes when present', () => {
    expect(canSendQuotationDirect(seller, ['quotation.manage', 'quotation.send_direct'])).toBe(true);
    expect(canSendQuotationDirect(seller, ['quotation.manage'])).toBe(false);
    expect(canApproveQuotation(director, ['quotation.view', 'quotation.approve'])).toBe(true);
    expect(canApproveQuotation(director, ['quotation.view'])).toBe(false);
  });

  it('falls back to roles in mock mode (no codes)', () => {
    expect(canSendQuotationDirect(seller, null)).toBe(true);
    // 0055: Trưởng BP Thị trường duyệt, Tổng quản không duyệt nữa (specs/truong-bp-sale).
    expect(canApproveQuotation({ id: '9', role: 'sales_head' }, null)).toBe(true);
    expect(canApproveQuotation(director, null)).toBe(false);
    expect(canApproveQuotation(seller, null)).toBe(false);
    expect(canApproveQuotation({ id: '8', role: 'manager' }, null)).toBe(false);
  });
});

describe('approvalBannerConfig', () => {
  const owner = { canSendDirect: false, canApprove: false, isOwner: true };

  it('tells a direct-send seller they need no approval', () => {
    expect(approvalBannerConfig('NONE', { ...owner, canSendDirect: true })?.title).toMatch(/trực tiếp/);
  });

  it('walks a seller who needs approval through each state', () => {
    expect(approvalBannerConfig('NONE', owner)?.title).toMatch(/cần Trưởng BP Thị trường duyệt/);
    expect(approvalBannerConfig('PENDING', owner)?.variant).toBe('warning');
    expect(approvalBannerConfig('APPROVED', owner)?.variant).toBe('success');
    const rejected = approvalBannerConfig('REJECTED', owner, {
      id: 1,
      action: 'REJECT',
      comment: 'Tăng markup',
      actorId: 7,
      actorName: 'Lê Minh',
      at: '2026-11-24T00:00:00Z',
    });
    expect(rejected).toMatchObject({ variant: 'danger', title: expect.stringContaining('Lê Minh') });
    expect(rejected?.detail).toContain('Tăng markup');
  });

  it('asks the approver to act on a pending quotation, shows nothing otherwise', () => {
    const approver = { canSendDirect: false, canApprove: true, isOwner: false };
    expect(approvalBannerConfig('PENDING', approver)?.title).toMatch(/chờ bạn duyệt/);
    expect(approvalBannerConfig('NONE', approver)).toBeNull();
  });

  it('names the seller who created the quotation for the approver', () => {
    const approver = { canSendDirect: false, canApprove: true, isOwner: false };
    const config = approvalBannerConfig('PENDING', approver, undefined, {
      name: 'ST5 Sale Minh',
      submittedAt: '26/11/2026 18:05',
    });
    expect(config?.title).toBe('Báo giá của ST5 Sale Minh đang chờ bạn duyệt');
    expect(config?.detail).toMatch(/^Do ST5 Sale Minh tạo · gửi duyệt 26\/11\/2026 18:05\. /);
  });
});
