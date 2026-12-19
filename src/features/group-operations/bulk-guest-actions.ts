import type { Detail, Request } from './types';

type Guest = Detail['guests'][number];
export interface BulkAction {
  status: 'READY' | 'PROCESSING' | 'RESULT_READY' | 'DELIVERED';
  label: string;
  guestIds: number[];
}

/**
 * Thao tác cho cả phiếu một lần thay vì bấm từng khách. Chỉ gồm khách đang đúng bước trước đó (và đủ hồ sơ
 * e-visa với "Đủ hồ sơ"); backend vẫn kiểm từng khách như khi bấm lẻ.
 */
export function bulkGuestActions(
  req: Request,
  guests: Guest[],
  staff: boolean,
  seller: boolean,
): BulkAction[] {
  const selected = guests.filter((g) => req.details.guestIds.includes(g.id));
  const at = (status: string, extra: (g: Guest) => boolean = () => true) =>
    selected.filter((g) => g.visaStatus === status && extra(g)).map((g) => g.id);
  const actions: BulkAction[] = [];
  if (staff && ['ACCEPTED', 'NEEDS_INFO'].includes(req.status))
    actions.push({
      status: 'READY',
      label: 'Đủ hồ sơ',
      guestIds: at('MISSING', (g) => !g.evisaMissingFields?.length),
    });
  if (staff && req.status === 'PROCESSING') {
    actions.push({ status: 'PROCESSING', label: 'Xử lý khách', guestIds: at('READY') });
    actions.push({ status: 'RESULT_READY', label: 'Có kết quả', guestIds: at('PROCESSING') });
  }
  if (seller && req.status === 'PROCESSING')
    actions.push({ status: 'DELIVERED', label: 'Đã bàn giao', guestIds: at('RESULT_READY') });
  return actions.filter((a) => a.guestIds.length > 1);
}

/** Số khách trong phiếu chưa được Seller bàn giao visa; còn > 0 thì backend chưa cho hoàn tất phiếu. */
export function undeliveredCount(req: Request, guests: Guest[]): number {
  return guests.filter((g) => req.details.guestIds.includes(g.id) && g.visaStatus !== 'DELIVERED').length;
}

/** Gửi lần lượt từng khách, lấy revision mới của phiếu sau mỗi lần; dừng ở lỗi đầu tiên (trang đã báo lỗi). */
export async function runBulk(
  act: (id: number, input: object) => Promise<unknown>,
  req: Request,
  action: BulkAction,
  body: string,
) {
  let revision = req.revision;
  for (const guestId of action.guestIds) {
    const result = (await act(req.id, {
      action: 'GUEST',
      guestId,
      status: action.status,
      body,
      revision,
    })) as Detail | null;
    if (!result) return false;
    revision = result.requests.find((r) => r.id === req.id)?.revision ?? revision + 1;
  }
  return true;
}
