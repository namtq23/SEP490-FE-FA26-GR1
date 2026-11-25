import { now } from '@/lib/clock';
import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '@/features/admin/utils/audit-diff';
import { markupAnalysis } from '../utils/markup-analysis';
import { buildPricingContext } from '../utils/pricing-context';
import { assertValid, nextCode, ruleFields as fields } from './rule-mock-utils';
import { ruleSamples } from './rule-samples.mock';
import type { RuleService } from './rule.service';
import type { RuleStatus } from './rule.types';
import { sharedRuleMock } from './shared-rule.mock';

const STATUS_LABEL: Record<RuleStatus, string> = { active: 'Đang áp dụng', paused: 'Tạm tắt' };

export const ruleMock: RuleService = {
  listRules: () => respond(() => mockStore.read((db) => db.rules)),
  saveRule: (input, id) =>
    respond(() =>
      mockStore.write(['rules', 'auditLogs'], (db) => {
        assertValid(input);
        const actor = requireActor(db);
        const stamp = now();
        if (id) {
          const rule = byId(db.rules, id, 'quy tắc');
          const before = structuredClone(rule);
          Object.assign(rule, input, { updatedAt: stamp });
          const changes = diffFields(before, rule, fields(db));
          logAudit(db, {
            actorId: actor.id,
            area: 'rules',
            action: 'sửa quy tắc',
            target: rule.name,
            changes,
          });
          return rule;
        }
        const rule = {
          ...input,
          id: newId('rule'),
          code: nextCode(db, 'rule', 'QT'),
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.rules.push(rule);
        logAudit(db, {
          actorId: actor.id,
          area: 'rules',
          action: 'tạo quy tắc',
          target: rule.name,
          after: STATUS_LABEL[rule.status],
          changes: initialFields(rule, fields(db)),
        });
        return rule;
      }),
    ),
  setRuleStatus: (id, status) =>
    respond(() =>
      mockStore.write(['rules', 'auditLogs'], (db) => {
        const rule = byId(db.rules, id, 'quy tắc');
        const before = rule.status;
        rule.status = status;
        rule.updatedAt = now();
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'rules',
          action: status === 'active' ? 'bật quy tắc' : 'tạm tắt quy tắc',
          target: rule.name,
          changes: [{ field: 'Trạng thái', before: STATUS_LABEL[before], after: STATUS_LABEL[status] }],
        });
        return rule;
      }),
    ),
  deleteRule: (id) =>
    respond(() =>
      mockStore.write(['rules', 'auditLogs'], (db) => {
        const rule = byId(db.rules, id, 'quy tắc');
        db.rules = db.rules.filter((r) => r.id !== id);
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'rules',
          action: 'xoá quy tắc',
          target: rule.name,
        });
      }),
    ),
  // Mock không lưu dòng điều chỉnh của báo giá theo quy tắc.
  listRuleQuotations: () => respond(() => ({ quotations: [], hiddenDrafts: 0, inactive: 0 })),
  listExceptions: () => respond(() => mockStore.read((db) => db.exceptions)),
  saveException: (input, id) =>
    respond(() =>
      mockStore.write(['exceptions', 'auditLogs'], (db) => {
        assertValid(input);
        if (!input.supplierId) throw new MockError('Chọn nhà cung cấp');
        const actor = requireActor(db);
        const stamp = now();
        if (id) {
          const ex = byId(db.exceptions, id, 'ngoại lệ');
          const before = structuredClone(ex);
          Object.assign(ex, input, { updatedAt: stamp });
          const changes = diffFields(before, ex, fields(db));
          logAudit(db, {
            actorId: actor.id,
            area: 'rules',
            action: 'sửa ngoại lệ nhà cung cấp',
            target: ex.name,
            changes,
          });
          return ex;
        }
        const ex = {
          ...input,
          id: newId('exc'),
          code: nextCode(db, 'exception', 'NL'),
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.exceptions.push(ex);
        logAudit(db, {
          actorId: actor.id,
          area: 'rules',
          action: 'tạo ngoại lệ nhà cung cấp',
          target: ex.name,
          changes: initialFields(ex, fields(db)),
        });
        return ex;
      }),
    ),
  setExceptionStatus: (id, status) =>
    respond(() =>
      mockStore.write(['exceptions', 'auditLogs'], (db) => {
        const ex = byId(db.exceptions, id, 'ngoại lệ');
        const before = ex.status;
        ex.status = status;
        ex.updatedAt = now();
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'rules',
          action: status === 'active' ? 'bật ngoại lệ nhà cung cấp' : 'tạm tắt ngoại lệ nhà cung cấp',
          target: ex.name,
          changes: [{ field: 'Trạng thái', before: STATUS_LABEL[before], after: STATUS_LABEL[status] }],
        });
        return ex;
      }),
    ),
  deleteException: (id) =>
    respond(() =>
      mockStore.write(['exceptions', 'auditLogs'], (db) => {
        const ex = byId(db.exceptions, id, 'ngoại lệ');
        db.exceptions = db.exceptions.filter((e) => e.id !== id);
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'rules',
          action: 'xoá ngoại lệ nhà cung cấp',
          target: ex.name,
        });
      }),
    ),
  ...sharedRuleMock,
  getPricingContext: (onDate) =>
    respond(
      () =>
        mockStore.read((db) =>
          buildPricingContext({
            rules: db.rules,
            exceptions: db.exceptions,
            sharedRules: db.sharedRules,
            seasons: db.seasons,
            onDate,
          }),
        ),
      0,
    ),
  listSamples: () => respond(() => mockStore.read(ruleSamples)),
  markupAnalysis: (source) =>
    respond(() =>
      mockStore.read((db) =>
        markupAnalysis({ quotes: db.quotations, segments: db.segments, seasons: db.seasons, source }),
      ),
    ),
};
