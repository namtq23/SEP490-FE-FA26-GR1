import { now } from '@/lib/clock';
import { logAudit, notify, userIdsByRole, userName } from '@/mocks/effects';
import { byId, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '@/features/admin/utils/audit-diff';
import { assertValid, nextCode, ruleFields } from './rule-mock-utils';
import type { RuleService } from './rule.service';
import type { SharedRule } from './rule.types';

import { decisionMock } from './shared-rule-decisions.mock';
import { SHARED_STATUS_LABEL, sharedById, statusChange } from './shared-rule-utils';

type SharedMock = Pick<
  RuleService,
  | 'listSharedRules'
  | 'saveSharedDraft'
  | 'proposeShared'
  | 'approveShared'
  | 'rejectShared'
  | 'duplicateShared'
>;

/** Quy tắc dùng chung: Nháp → Chờ Tổng quản duyệt → Đã duyệt | Từ chối (state-machines.md). */
export const sharedRuleMock: SharedMock = {
  listSharedRules: () => respond(() => mockStore.read((db) => db.sharedRules)),
  saveSharedDraft: (input, id) =>
    respond(() =>
      mockStore.write(['sharedRules', 'auditLogs'], (db) => {
        assertValid(input);
        const actor = requireActor(db);
        const stamp = now();
        if (id) {
          const rule = sharedById(db, id, 'draft');
          const before = structuredClone(rule);
          Object.assign(rule, input, { updatedAt: stamp });
          const changes = diffFields(before, rule, ruleFields(db));
          logAudit(db, {
            actorId: actor.id,
            area: 'shared_rules',
            action: 'sửa nháp quy tắc dùng chung',
            target: rule.name,
            changes,
          });
          return rule;
        }
        const rule: SharedRule = {
          ...input,
          id: newId('shr'),
          code: nextCode(db, 'sharedRule', 'DC'),
          status: 'draft',
          proposedBy: actor.id,
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.sharedRules.push(rule);
        logAudit(db, {
          actorId: actor.id,
          area: 'shared_rules',
          action: 'tạo nháp quy tắc dùng chung',
          target: rule.name,
          after: 'Nháp',
          changes: initialFields(rule, ruleFields(db)),
        });
        return rule;
      }),
    ),
  proposeShared: (id) =>
    respond(() =>
      mockStore.write(['sharedRules', 'notifications', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const rule = sharedById(db, id, 'draft');
        Object.assign(rule, { status: 'pending', proposedBy: actor.id, proposedAt: now(), updatedAt: now() });
        notify(db, userIdsByRole(db, 'department_head'), {
          kind: 'shared_rule_pending',
          title: `${userName(db, actor.id)} đề xuất quy tắc dùng chung "${rule.name}"`,
          actorId: actor.id,
          link: `/rules/shared?id=${rule.id}`,
        });
        logAudit(db, {
          actorId: actor.id,
          area: 'shared_rules',
          action: 'đề xuất quy tắc dùng chung',
          target: rule.name,
          before: 'Nháp',
          after: 'Chờ duyệt',
          changes: statusChange('draft', 'pending'),
        });
        return rule;
      }),
    ),
  ...decisionMock,
  duplicateShared: (id) =>
    respond(() =>
      mockStore.write(['sharedRules', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        const source = byId(db.sharedRules, id, 'quy tắc dùng chung');
        const stamp = now();
        const copy: SharedRule = {
          ...structuredClone(source),
          id: newId('shr'),
          code: nextCode(db, 'sharedRule', 'DC'),
          status: 'draft',
          proposedBy: actor.id,
          proposedAt: undefined,
          decidedBy: undefined,
          decidedAt: undefined,
          rejectCategory: undefined,
          rejectReason: undefined,
          approvalNote: undefined,
          clonedFromId: source.id,
          createdBy: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.sharedRules.push(copy);
        logAudit(db, {
          actorId: actor.id,
          area: 'shared_rules',
          action: 'nhân bản thành nháp mới',
          target: copy.name,
          before: `${source.code} · ${SHARED_STATUS_LABEL[source.status]}`,
          after: `${copy.code} · Nháp`,
        });
        return copy;
      }),
    ),
};
