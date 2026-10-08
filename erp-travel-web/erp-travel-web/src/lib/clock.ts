import { todayISO } from './dates';
import type { ISODate, ISODateTime } from '@/types/common';

/**
 * Đồng hồ của app. Mặc định theo giờ máy; đặt `VITE_DEMO_TODAY=2026-10-06` để cố định "hôm nay"
 * khi demo (trạng thái HĐ sắp hết hạn, đoàn sắp khởi hành… tính theo ngày này).
 */
const DEMO_TODAY = import.meta.env.VITE_DEMO_TODAY;

export function today(): ISODate {
  return DEMO_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(DEMO_TODAY) ? DEMO_TODAY : todayISO();
}

export function now(): ISODateTime {
  return new Date().toISOString();
}
