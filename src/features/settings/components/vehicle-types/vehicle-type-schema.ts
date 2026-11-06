import { z } from 'zod';

/** Loại xe: tên và số chỗ ngồi hợp lệ trên form (FE chặn 1–50 chỗ). */
export const vehicleTypeSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên loại xe').max(100, 'Tên tối đa 100 ký tự'),
  seatCapacity: z.coerce
    .number({ error: 'Nhập số chỗ ngồi hợp lệ' })
    .int('Số chỗ phải là số nguyên')
    .min(1, 'Số chỗ tối thiểu là 1')
    .max(50, 'Số chỗ tối đa là 50'),
});

/** Giá trị ô nhập của form (zod tự ép số chỗ ngồi từ chuỗi ô input). */
export type VehicleTypeFormValues = z.input<typeof vehicleTypeSchema>;
/** Giá trị sau khi zod kiểm/ép kiểu — dùng khi gọi API. */
export type VehicleTypeFormOutput = z.output<typeof vehicleTypeSchema>;
