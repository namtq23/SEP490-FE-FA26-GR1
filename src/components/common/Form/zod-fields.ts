import { z } from 'zod';

/** Ô số nhận chuỗi người dùng gõ ("1.200", "15,5", "−10") rồi chuyển thành số; lỗi tiếng Việt dưới trường. */
const normalize = (text: string) => text.replace(/\s/g, '').replace(/[−–]/g, '-');

export function numberField(
  label: string,
  opts: { min: number; max: number; int?: boolean; rangeMessage?: string },
) {
  const pattern = opts.int ? /^-?\d+$/ : /^-?\d+(\.\d{1,2})?$/;
  const rangeMessage = opts.rangeMessage ?? `${label} từ ${opts.min} đến ${opts.max}`;
  return z
    .string()
    .trim()
    .min(1, `Nhập ${label.toLowerCase()}`)
    .transform((t) => {
      const n = normalize(t);
      // "1.200" = nghìn (VND); "15,5" = thập phân.
      return opts.int ? n.replace(/\./g, '') : n.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    })
    .pipe(
      z
        .string()
        .regex(pattern, opts.int ? `${label} là số nguyên` : `${label} là số, tối đa 2 số lẻ`)
        .transform(Number)
        .pipe(z.number().min(opts.min, rangeMessage).max(opts.max, rangeMessage)),
    );
}

export const dateField = (message: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message);

/** Hiển thị số trong ô nhập theo kiểu vi-VN (dấu phẩy thập phân). */
export const numberText = (n: number | undefined | null) =>
  n === undefined || n === null ? '' : String(n).replace('.', ',');
