import { describe, expect, it } from 'vitest';
import { matrixComfortWidth } from '../utils/matrix-size';
import { defaultPanelWidth, snapPanelWidth } from './use-pdf-panel';

/** Hàng ma trận + PDF ở 1440px: 1440 − sidebar 240 − lề trang 48 − viền khung 2. */
const ROW_AT_1440 = 1150;

describe('Rộng mặc định khung PDF', () => {
  it('4 phân khúc ở 1440px: 40% làm ma trận chật → 35%, đủ chỗ cho cột 144px', () => {
    const need = matrixComfortWidth(4);
    expect(defaultPanelWidth(ROW_AT_1440, need)).toBe(35);
    expect(ROW_AT_1440 * 0.65 - 4).toBeGreaterThanOrEqual(need);
  });

  it('ít phân khúc hoặc màn rộng hơn: giữ 40%', () => {
    expect(defaultPanelWidth(ROW_AT_1440, matrixComfortWidth(2))).toBe(40);
    expect(defaultPanelWidth(1600, matrixComfortWidth(4))).toBe(40);
  });

  it('chưa đo được khung → 40%; kéo tay vẫn trong 25–60%, bước 5%', () => {
    expect(defaultPanelWidth(0, matrixComfortWidth(4))).toBe(40);
    expect(snapPanelWidth(33)).toBe(35);
    expect(snapPanelWidth(10)).toBe(25);
    expect(snapPanelWidth(80)).toBe(60);
  });
});
