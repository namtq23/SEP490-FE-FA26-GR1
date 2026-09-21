export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
export const MOCK_DELAY_MS = 350; // Giả lập độ trễ mạng
