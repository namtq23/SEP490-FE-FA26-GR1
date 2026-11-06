import { describe, expect, it } from 'vitest';
import { vehicleTypeSchema } from './vehicle-type-schema';

const parse = (seatCapacity: number) => vehicleTypeSchema.safeParse({ name: 'Xe 29 chỗ', seatCapacity });
const message = (seatCapacity: number) =>
  parse(seatCapacity).error?.issues.find((i) => i.path[0] === 'seatCapacity')?.message;

describe('Loại xe — số chỗ ngồi trên form', () => {
  it('chấp nhận từ 1 đến 50 chỗ', () => {
    expect(parse(1).success).toBe(true);
    expect(parse(29).success).toBe(true);
    expect(parse(50).success).toBe(true);
  });

  it('chặn dưới 1 hoặc trên 50 chỗ', () => {
    expect(message(0)).toBe('Số chỗ tối thiểu là 1');
    expect(message(51)).toBe('Số chỗ tối đa là 50');
  });
});
