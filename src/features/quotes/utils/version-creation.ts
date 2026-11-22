import { z } from 'zod';

export const versionCreationSchema = z.object({
  reason: z.string().trim().min(1, 'Nhập lý do tạo phiên bản mới.').max(2000, 'Lý do tối đa 2.000 ký tự.'),
});
