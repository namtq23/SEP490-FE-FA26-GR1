import { describe, expect, it } from 'vitest';
import { buildSeed } from '@/mocks/seed';
import { SEED_RULES } from '@/mocks/seed/rules';
import { formValues, ruleFormSchema, toRuleLike } from '../components/editor/rule-form';
import { changeRuleService, kindsForService } from '../components/editor/editor-config';
import { ruleSamples } from '../services/rule-samples.mock';
import { catalogNames, ruleValueText, describeConditions } from './rule-format';
import { evaluateExample, exampleTable, pickExample, type ExampleLookup } from './rule-example';
import { validateRule } from './rule-validation';

const db = buildSeed();
const samples = ruleSamples(db);
const name = catalogNames(db);
const lookup: ExampleLookup = { today: '2026-10-06', seasons: db.seasons, name };
const weekend = SEED_RULES.find((r) => r.id === 'rule-weekend')!;
const defaults = { from: '2026-10-06', to: '2027-10-05' };
const issues = (values: unknown) => {
  const r = ruleFormSchema.safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('Trình sửa quy tắc: form ↔ quy tắc', () => {
  it('cảnh điểm không giữ hoặc gửi điều kiện hạng sao của khách sạn', () => {
    const hotel = formValues(weekend, defaults);
    const attraction = changeRuleService(hotel, 'rule', 'attraction');
    expect(attraction.scope.star_tier).toBeNull();
    expect(toRuleLike(attraction).conditions.some((c) => c.attribute === 'star_tier')).toBe(false);
    expect(formValues({ ...weekend, serviceTypes: ['attraction'] }, defaults).scope.star_tier).toBeNull();
    expect(
      toRuleLike({ ...hotel, serviceTypes: ['attraction'] }).conditions.some(
        (c) => c.attribute === 'star_tier',
      ),
    ).toBe(false);
    expect(toRuleLike(hotel).conditions.some((c) => c.attribute === 'star_tier')).toBe(true);
  });
  it('chỉ lưu một dịch vụ; bản ghi nhiều dịch vụ không bị âm thầm cắt khi mở', () => {
    const values = formValues({ ...weekend, serviceTypes: ['hotel', 'attraction'] }, defaults);
    expect(values.serviceTypes).toEqual(['hotel', 'attraction']);
    expect(issues(values)).toContain('serviceTypes: Chọn đúng một loại dịch vụ');
    expect(issues({ ...values, serviceTypes: [] })).toContain('serviceTypes: Chọn đúng một loại dịch vụ');
  });

  it('loại quy tắc thay đổi theo dịch vụ và chế độ; Min-stay chỉ dành cho khách sạn', () => {
    expect(kindsForService('rule', 'hotel')).toEqual(['surcharge', 'discount', 'foc', 'markup', 'min_stay']);
    expect(kindsForService('rule', 'attraction')).toEqual(['surcharge', 'discount', 'foc', 'markup']);
    expect(kindsForService('rule', 'vehicle')).toEqual(['surcharge', 'discount', 'foc', 'markup']);
    expect(kindsForService('exception', 'attraction')).toEqual(['surcharge', 'discount', 'foc']);
    expect(kindsForService('exception', 'vehicle')).toEqual(['surcharge', 'discount', 'foc']);
    expect(kindsForService('shared', 'attraction')).toContain('margin_floor');
    expect(kindsForService('shared', 'vehicle')).toContain('margin_floor');
    expect(kindsForService('rule', 'restaurant')).toEqual([]);
    expect(kindsForService('rule', 'visa')).toEqual(['surcharge', 'discount', 'foc', 'markup']);
    expect(kindsForService('shared', 'visa')).toContain('margin_floor');
    expect(kindsForService('rule', 'visa')).not.toContain('min_stay');
    const values = formValues({ ...weekend, kind: 'min_stay', serviceTypes: ['attraction'] }, defaults);
    expect(issues(values)).toContain('kind: Loại quy tắc không áp dụng cho dịch vụ đã chọn');
    const vehicleMinStay = formValues({ ...weekend, kind: 'min_stay', serviceTypes: ['vehicle'] }, defaults);
    expect(issues(vehicleMinStay)).toContain('kind: Loại quy tắc không áp dụng cho dịch vụ đã chọn');
  });

  it('quy tắc xe bắt buộc chọn đúng một vùng miền (Miền Bắc/Trung/Nam)', () => {
    const allRegions = formValues({ ...weekend, kind: 'surcharge', serviceTypes: ['vehicle'] }, defaults);
    expect(issues(allRegions)).toContain(
      'scope.region: Chọn đúng một vùng miền: Miền Bắc, Miền Trung hoặc Miền Nam',
    );

    const twoRegions = {
      ...allRegions,
      scope: { ...allRegions.scope, region: ['101', '102'] },
    };
    expect(issues(twoRegions)).toContain(
      'scope.region: Chọn đúng một vùng miền: Miền Bắc, Miền Trung hoặc Miền Nam',
    );

    const north = { ...allRegions, scope: { ...allRegions.scope, region: ['101'] } };
    expect(issues(north)).toEqual([]);
    expect(toRuleLike(north).conditions).toContainEqual({
      attribute: 'region',
      operator: 'in',
      values: ['101'],
    });

    expect(
      validateRule({
        name: 'Xe test',
        serviceTypes: ['vehicle'],
        value: { mode: 'percent', amount: 10 },
        conditions: [],
        validFrom: '2026-10-01',
        validTo: '2026-12-31',
      }).region,
    ).toBe('Chọn đúng một vùng miền: Miền Bắc, Miền Trung hoặc Miền Nam');
    expect(
      validateRule({
        name: 'Xe test',
        serviceTypes: ['vehicle'],
        value: { mode: 'percent', amount: 10 },
        conditions: [{ attribute: 'region', operator: 'in', values: ['101'] }],
        validFrom: '2026-10-01',
        validTo: '2026-12-31',
      }).region,
    ).toBeUndefined();
  });

  it('giữ nguyên vùng miền của quy tắc xe và khu vực của quy tắc khách sạn khi mở', () => {
    const vehicleConditions = [
      { attribute: 'region' as const, operator: 'in' as const, values: ['101'] },
    ];
    const vehicle = formValues(
      { ...weekend, serviceTypes: ['vehicle'], conditions: vehicleConditions },
      defaults,
    );
    expect(vehicle.scope.region).toEqual(['101']);
    const hotelConditions = [
      { attribute: 'region' as const, operator: 'in' as const, values: ['rg-hn', 'rg-hl'] },
    ];
    const hotel = formValues({ ...weekend, conditions: hotelConditions }, defaults);
    expect(hotel.scope.region).toEqual(['rg-hn', 'rg-hl']);
  });

  it('đổi dịch vụ thay thế lựa chọn cũ, đặt lại loại không phù hợp và bỏ NCC cũ', () => {
    const values = formValues({ ...weekend, kind: 'min_stay', supplierId: 'hotel-1' }, defaults);
    const next = changeRuleService(values, 'rule', 'attraction');
    expect(next).toMatchObject({ serviceTypes: ['attraction'], kind: 'surcharge', supplierId: '' });
    expect(next.name).toBe(values.name);
    expect(changeRuleService({ ...values, kind: 'foc' }, 'rule', 'attraction').kind).toBe('foc');
    expect(changeRuleService(next, 'rule', 'hotel').serviceTypes).toEqual(['hotel']);
  });

  it('quy tắc → form → quy tắc giữ nguyên (phạm vi thành chip, điều kiện thành dòng)', () => {
    const v = formValues(weekend, defaults);
    expect(v.scope.star_tier).toEqual(['st-4', 'st-5i', 'st-5l', 'st-5n']);
    expect(v.scope.segment).toBeNull();
    expect(v.conditions).toEqual([
      { attribute: 'weekday', operator: 'in', values: ['5', '6'], value: '', max: '' },
    ]);
    expect(issues(v)).toEqual([]);
    const back = toRuleLike(v);
    expect(back.value).toEqual({ mode: 'percent', amount: 15, currency: undefined });
    expect(back.conditions).toEqual(weekend.conditions);
  });

  it('Giảm giá lưu số âm; FOC n+1; min-stay số đêm', () => {
    const base = formValues({ kind: 'discount', serviceTypes: ['hotel'] }, defaults);
    expect(toRuleLike({ ...base, name: 'Giảm', amount: '10' }).value.amount).toBe(-10);
    expect(toRuleLike({ ...base, name: 'FOC', kind: 'foc', focPaid: '15', focFree: '1' }).focPolicy).toEqual({
      paid: 15,
      free: 1,
    });
    expect(toRuleLike({ ...base, name: 'Ở tối thiểu', kind: 'min_stay', minNights: '3' }).minNights).toBe(3);
  });

  it('lỗi theo EXPERIENCE: +150% · bỏ trống hạng sao · đến < từ · thiếu giá trị điều kiện', () => {
    const v = formValues(weekend, defaults);
    expect(issues({ ...v, amount: '150' })).toContain('amount: Nhập % từ −99 đến 100');
    expect(issues({ ...v, scope: { ...v.scope, star_tier: [] } })).toContain(
      'scope.star_tier: Chọn ít nhất một hạng sao',
    );
    expect(issues({ ...v, validTo: '2026-01-01' })).toContain('validTo: Ngày kết thúc phải sau ngày bắt đầu');
    expect(
      issues({
        ...v,
        conditions: [{ attribute: 'group_size', operator: 'between', values: [], value: '20', max: '10' }],
      }),
    ).toContain('conditions.0.value: Khoảng không hợp lệ');
    expect(validateRule({ ...weekend, value: { mode: 'percent', amount: -120 } }).value).toBe(
      'Nhập % từ −99 đến 100',
    );
  });

  it('hiển thị: giá trị và điều kiện', () => {
    expect(ruleValueText(weekend)).toBe('+15%');
    expect(
      ruleValueText({ kind: 'foc', value: { mode: 'percent', amount: 0 }, focPolicy: { paid: 15, free: 1 } }),
    ).toBe('15+1');
    expect(describeConditions(weekend.conditions, name)).toBe(
      'Hạng sao 4★, 5★ quốc tế, 5★ local, 5★ gần ngưỡng; đêm thứ 6, thứ 7',
    );
  });
});

describe('Ô Ví dụ trước/sau (cùng bộ xét điều kiện với báo giá)', () => {
  it('Flow 6: Furama Deluxe, đêm thứ 7 12/12/2026: 140,00 → 161,00', () => {
    const ex = pickExample(weekend, samples, lookup)!;
    expect(ex).toMatchObject({ applies: true, date: '2026-12-12', beforeUsd: 140, afterUsd: 161 });
    expect(ex.sample.supplierName).toBe('Furama Resort Đà Nẵng');
  });

  it('dòng không thuộc phạm vi ghi lý do, vd "Không áp — 3★"', () => {
    const bamboo = samples.find((s) => s.supplierId === 'sup-bamboo')!;
    expect(evaluateExample(weekend, bamboo, lookup)).toMatchObject({
      applies: false,
      reason: 'Không áp — 3★',
    });
    const tet = db.sharedRules.find((r) => r.id === 'shr-tet-surcharge')!;
    const rows = exampleTable(tet, samples, lookup);
    expect(rows).toHaveLength(4);
    expect(rows.filter((r) => r.applies).every((r) => r.date && r.date >= '2026-12-20')).toBe(true);
    expect(rows.some((r) => r.reason === 'Không áp — 3★')).toBe(true);
  });

  it('đổi sang visa thì số tiền mặc định USD, đổi đi thì về VND', () => {
    const base = formValues({ kind: 'surcharge', serviceTypes: ['hotel'] }, defaults);
    const visa = changeRuleService(base, 'rule', 'visa');
    expect(visa).toMatchObject({ serviceTypes: ['visa'], currency: 'USD' });
    expect(visa.scope.star_tier).toBeNull();
    expect(changeRuleService(visa, 'rule', 'hotel').currency).toBe('VND');
    expect(changeRuleService(base, 'rule', 'attraction').currency).toBe(base.currency);
  });
});
