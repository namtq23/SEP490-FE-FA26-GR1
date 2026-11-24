import type { FulfilmentStage } from '../services/quotation.types';

/** UC-D01: thứ tự bước vận hành sau xác nhận (khớp BE `set_quotation_fulfilment_stage`). */
export const STAGE_ORDER: FulfilmentStage[] = [
  'CONFIRMED',
  'PREPARING',
  'RUNNING',
  'AWAITING_FEEDBACK',
  'DONE',
];

export const NEXT_STAGE: Partial<Record<FulfilmentStage, FulfilmentStage>> = {
  CONFIRMED: 'PREPARING',
  PREPARING: 'RUNNING',
  RUNNING: 'AWAITING_FEEDBACK',
  AWAITING_FEEDBACK: 'DONE',
};

/** Nhãn nút khi chuyển TỚI bước này (lý do chỉ bắt buộc khi tới Hoàn tất hoặc mở lại). */
export const STAGE_ACTION_LABEL: Partial<Record<FulfilmentStage, string>> = {
  PREPARING: 'Bắt đầu chuẩn bị đoàn',
  RUNNING: 'Bắt đầu chạy',
  AWAITING_FEEDBACK: 'Chuyển sang chờ feedback',
  DONE: 'Hoàn tất',
};

export function isReopenToAwaitingFeedback(from: FulfilmentStage | undefined, to: FulfilmentStage) {
  return from === 'DONE' && to === 'AWAITING_FEEDBACK';
}

export function stageNeedsReason(from: FulfilmentStage | undefined, to: FulfilmentStage) {
  return to === 'DONE' || isReopenToAwaitingFeedback(from, to);
}
