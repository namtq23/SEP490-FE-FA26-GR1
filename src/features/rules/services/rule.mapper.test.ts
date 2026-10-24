import { describe, expect, it } from 'vitest';
import {
  toExceptionBody,
  toPriceException,
  toPriceRule,
  toRuleBody,
  type ApiRule,
  type ApiRuleKind,
} from './rule.mapper';
import { RULE_KINDS, type PriceExceptionInput, type PriceRuleInput } from './rule.types';

const api: ApiRule = {
  id: 7,
  code: 'QT-0007',
  name: 'Phụ thu cuối tuần',
  kind: 'SURCHARGE',
  serviceCategories: ['ACCOMMODATION'],
  supplierId: null,
  value: { mode: 'PERCENT', amount: 15 },
  focPolicy: null,
  minNights: null,
  conditions: [
    { attribute: 'weekday', operator: 'in', values: ['5', '6'] },
    { attribute: 'segment', operator: 'in', values: ['1'] },
  ],
  validFrom: '2026-10-01',
  validTo: '2026-12-31',
  status: 'ACTIVE',
  documentRef: null,
  note: null,
  createdBy: 4,
  createdAt: '2026-10-24T08:00:00.000Z',
  updatedAt: '2026-10-24T08:00:00.000Z',
};

const input: PriceRuleInput = {
  name: 'Phụ thu cuối tuần',
  kind: 'surcharge',
  status: 'active',
  value: { mode: 'percent', amount: 15 },
  serviceTypes: ['hotel'],
  conditions: api.conditions,
  validFrom: '2026-10-01',
  validTo: '2026-12-31',
};

describe('rule.mapper — BE → FE', () => {
  it('maps a general rule with ids as strings and FE enums', () => {
    expect(toPriceRule(api)).toEqual({
      id: '7',
      code: 'QT-0007',
      name: 'Phụ thu cuối tuần',
      kind: 'surcharge',
      status: 'active',
      value: { mode: 'percent', amount: 15 },
      serviceTypes: ['hotel'],
      conditions: api.conditions,
      validFrom: '2026-10-01',
      validTo: '2026-12-31',
      createdBy: '4',
      createdAt: api.createdAt,
      updatedAt: api.updatedAt,
    });
  });

  it.each<[ApiRuleKind, string]>([
    ['SURCHARGE', 'surcharge'],
    ['DISCOUNT', 'discount'],
    ['FOC', 'foc'],
    ['MARKUP', 'markup'],
    ['MIN_STAY', 'min_stay'],
  ])('maps kind %s → %s', (apiKind, kind) => {
    expect(toPriceRule({ ...api, kind: apiKind }).kind).toBe(kind);
  });

  it('keeps a signed amount with its currency', () => {
    const rule = toPriceRule({
      ...api,
      kind: 'DISCOUNT',
      value: { mode: 'AMOUNT', amount: -200000, currency: 'VND' },
    });
    expect(rule.value).toEqual({ mode: 'amount', amount: -200000, currency: 'VND' });
  });

  it('maps FOC and min-stay, which carry no value', () => {
    const foc = toPriceRule({ ...api, kind: 'FOC', value: null, focPolicy: { paid: 15, free: 1 } });
    expect(foc).toMatchObject({
      kind: 'foc',
      focPolicy: { paid: 15, free: 1 },
      value: { mode: 'percent', amount: 0 },
    });
    expect(toPriceRule({ ...api, kind: 'MIN_STAY', value: null, minNights: 2 }).minNights).toBe(2);
  });

  it('drops empty condition fields and stringifies ids', () => {
    const rule = toPriceRule({
      ...api,
      conditions: [
        { attribute: 'group_size', operator: 'between', value: 10, max: 20, values: undefined },
        { attribute: 'star_tier', operator: 'in', values: [3 as unknown as string] },
      ],
    });
    expect(rule.conditions).toEqual([
      { attribute: 'group_size', operator: 'between', value: 10, max: 20 },
      { attribute: 'star_tier', operator: 'in', values: ['3'] },
    ]);
  });

  it('maps a paused supplier rule to a PriceException', () => {
    const ex = toPriceException({
      ...api,
      supplierId: 3,
      status: 'PAUSED',
      documentRef: 'PL01/HD-KS-HN01-2026',
    });
    expect(ex).toMatchObject({ supplierId: '3', status: 'paused', documentRef: 'PL01/HD-KS-HN01-2026' });
  });
});

describe('rule.mapper — FE → BE', () => {
  it('builds the /rules body', () => {
    expect(toRuleBody({ ...input, note: '  ' })).toEqual({
      name: 'Phụ thu cuối tuần',
      kind: 'SURCHARGE',
      serviceCategories: ['ACCOMMODATION'],
      value: { mode: 'PERCENT', amount: 15 },
      focPolicy: null,
      minNights: null,
      conditions: api.conditions,
      validFrom: '2026-10-01',
      validTo: '2026-12-31',
      status: 'ACTIVE',
      note: null,
    });
  });

  it('sends an amount with currency, defaulting to VND', () => {
    expect(
      toRuleBody({ ...input, kind: 'discount', value: { mode: 'amount', amount: -50000 } }).value,
    ).toEqual({
      mode: 'AMOUNT',
      amount: -50000,
      currency: 'VND',
    });
  });

  it('sends no value for FOC / min-stay, only their own fields', () => {
    const foc = toRuleBody({ ...input, kind: 'foc', focPolicy: { paid: 20, free: 1 }, minNights: 3 });
    expect(foc).toMatchObject({
      kind: 'FOC',
      value: null,
      focPolicy: { paid: 20, free: 1 },
      minNights: null,
    });
    const stay = toRuleBody({ ...input, kind: 'min_stay', minNights: 2, status: 'paused' });
    expect(stay).toMatchObject({
      kind: 'MIN_STAY',
      value: null,
      focPolicy: null,
      minNights: 2,
      status: 'PAUSED',
    });
  });

  it('covers every constant kind', () => {
    const kinds = RULE_KINDS.map((kind) => toRuleBody({ ...input, kind }).kind);
    expect(kinds).toEqual(['SURCHARGE', 'DISCOUNT', 'FOC', 'MARKUP', 'MIN_STAY']);
  });

  it('adds supplier and document reference for /rule-exceptions', () => {
    const ex: PriceExceptionInput = { ...input, supplierId: '3', documentRef: ' PL01 ' };
    expect(toExceptionBody(ex)).toMatchObject({ supplierId: 3, documentRef: 'PL01' });
    expect(toExceptionBody({ ...ex, documentRef: undefined }).documentRef).toBeNull();
  });

  it('round-trips through the BE shape', () => {
    const body = toRuleBody(input);
    const back = toPriceRule({ ...api, ...body, supplierId: null, documentRef: null });
    expect(back).toMatchObject({ kind: input.kind, value: input.value, serviceTypes: input.serviceTypes });
  });
});
