import { describe, expect, it } from 'vitest';
import {
  emptyMenuItems,
  hasMenuInput,
  toMenuItemsInput,
  toMenuItemsValues,
  validateMenuItems,
  type MenuItemsFormValues,
} from './menu-items-schema';

const values = (over: Partial<MenuItemsFormValues> = {}): MenuItemsFormValues => ({
  ...emptyMenuItems(),
  ...over,
});
const row = (name: string, note = '') => ({ name, note });
const issuesOf = (v: MenuItemsFormValues) =>
  Object.fromEntries(validateMenuItems(v).map((i) => [i.path.join('.'), i.message]));

describe('Danh sách món của suất ăn — kiểm trên form', () => {
  it('bỏ trống cả phần suất ăn thì không báo lỗi (BE nhận null)', () => {
    expect(hasMenuInput(emptyMenuItems())).toBe(false);
    expect(issuesOf(emptyMenuItems())).toEqual({});
    expect(toMenuItemsInput(emptyMenuItems())).toBeNull();
  });

  it('đã nhập số khách thì phải có ít nhất một món', () => {
    expect(issuesOf(values({ minPax: '10' }))).toEqual({ items: 'Thêm ít nhất một món' });
  });

  it('dòng chỉ có ghi chú thì bắt nhập tên món ngay ô đó', () => {
    expect(issuesOf(values({ items: [row('', 'ít cay')] }))).toEqual({
      'items.0.name': 'Nhập tên món',
    });
  });

  it('dòng trống hoàn toàn không tính là món', () => {
    expect(issuesOf(values({ items: [row('Gỏi cuốn'), row('')] }))).toEqual({});
    expect(toMenuItemsInput(values({ items: [row('Gỏi cuốn'), row('')] }))?.items).toHaveLength(1);
  });

  it('số khách phải là số nguyên trong khoảng, tối đa ≥ tối thiểu', () => {
    const base = { items: [row('Gỏi cuốn')] };
    expect(issuesOf(values({ ...base, minPax: '0' }))).toMatchObject({
      minPax: expect.stringContaining('số nguyên'),
    });
    expect(issuesOf(values({ ...base, minPax: '1,5' }))).toMatchObject({
      minPax: expect.stringContaining('số nguyên'),
    });
    expect(issuesOf(values({ ...base, minPax: '20', maxPax: '10' }))).toEqual({
      maxPax: 'Số khách tối đa phải từ số khách tối thiểu trở lên',
    });
    expect(issuesOf(values({ ...base, minPax: '10', maxPax: '40' }))).toEqual({});
  });
});

describe('Chuyển đổi danh sách món giữa form và JSON của BE', () => {
  it('form → JSON: cắt khoảng trắng, bỏ ghi chú rỗng, số khách trống thành null', () => {
    expect(toMenuItemsInput(values({ items: [row('  Gỏi cuốn  ', '  2 cuốn/khách ')] }))).toEqual({
      minPax: null,
      maxPax: null,
      items: [{ name: 'Gỏi cuốn', note: '2 cuốn/khách' }],
    });
    expect(toMenuItemsInput(values({ items: [row('Cá kho tộ')] }))?.items[0]).toEqual({ name: 'Cá kho tộ' });
  });

  it('form → JSON không bao giờ chứa giá — giá/pax nhập ở bảng giá', () => {
    const json = toMenuItemsInput(values({ minPax: '10', items: [row('Gỏi cuốn')] }));
    expect(Object.keys(json ?? {})).toEqual(['minPax', 'maxPax', 'items']);
    expect(Object.keys(json?.items[0] ?? {})).toEqual(['name']);
  });

  it('JSON → form: rỗng khi BE trả null, giữ đúng món khi có dữ liệu', () => {
    expect(toMenuItemsValues(null)).toEqual(emptyMenuItems());
    expect(toMenuItemsValues({ minPax: 10, maxPax: 40, items: [{ name: 'Gỏi cuốn' }] })).toEqual({
      minPax: '10',
      maxPax: '40',
      items: [row('Gỏi cuốn')],
    });
  });

  it('đi vòng form → JSON → form không đổi dữ liệu', () => {
    const v = values({ minPax: '10', maxPax: '40', items: [row('Gỏi cuốn', 'ít cay'), row('Canh chua')] });
    expect(toMenuItemsValues(toMenuItemsInput(v))).toEqual(v);
  });
});
