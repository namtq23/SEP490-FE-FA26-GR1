import { describe, expect, it } from 'vitest';
import { STATUS_MAP, statusMeta } from './status-map';

describe('Bảng ánh xạ trạng thái (DESIGN.md)', () => {
  it('phủ mọi nhãn trong state-machines.md với đúng biến thể', () => {
    expect(statusMeta('priceSheet', 'pending')).toMatchObject({ label: 'Chờ duyệt', variant: 'gold' });
    expect(statusMeta('priceSheet', 'expired').variant).toBe('muted');
    expect(statusMeta('rate', 'upcoming').variant).toBe('info');
    expect(statusMeta('quotation', 'cancelled')).toMatchObject({ label: 'Huỷ', variant: 'danger' });
    expect(statusMeta('contract', 'negotiating').variant).toBe('info');
    expect(statusMeta('contract', 'expiring').variant).toBe('gold');
    expect(statusMeta('sharedRule', 'rejected').variant).toBe('danger');
    expect(statusMeta('survey', 'reviewed').label).toBe('Đã nhận xét');
    expect(statusMeta('surveyVerdict', 'conditional').variant).toBe('gold');
    expect(statusMeta('user', 'inactive').variant).toBe('muted');
    expect(statusMeta('serviceItem', 'inactive')).toMatchObject({ label: 'Đã ngưng', variant: 'muted' });
    expect(statusMeta('season', 'disabled')).toMatchObject({ label: 'Đã tắt', variant: 'muted' });
    expect(statusMeta('segment', 'active')).toMatchObject({ label: 'Đang dùng', variant: 'success' });
    expect(statusMeta('supplier', 'inactive')).toMatchObject({ label: 'Ngừng dùng', variant: 'muted' });
    expect(Object.keys(STATUS_MAP)).toHaveLength(13);
  });
});
