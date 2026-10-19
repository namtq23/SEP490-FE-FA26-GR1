import { isMock } from '@/lib/config';

/**
 * Feature NCC đang nối API thật (`VITE_REAL_API_FEATURES` có `suppliers`). Một số trường FE chưa có
 * cột ở BE/DB (vd số chỗ của tuyến xe, loại/ghi chú HĐ) → form ẩn/khoá thay vì nhận rồi bỏ mất.
 */
export const SUPPLIERS_API = !isMock('suppliers');
