import { now } from '@/lib/clock';
import { formatDate } from '@/lib/format';
import { logAudit, notify, userName } from '@/mocks/effects';
import { MockError, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { RuleService } from './rule.service';
import { SHARED_REJECT_LABELS } from './rule.types';
import { sharedById, statusChange } from './shared-rule-utils';

/** Tổng quản quyết định đề xuất Chờ duyệt: Duyệt (hiệu lực, ghi chú) hoặc Từ chối (nhóm lý do + ghi chú bắt buộc). */
export const decisionMock: Pick<RuleService, 'approveShared' | 'rejectShared'> = {
  approveShared: (id, input) =>
    respond(() =>
      mockStore.write(['sharedRules', 'notifications', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (!input.validFrom || !input.validTo) throw new MockError('Chọn hiệu lực từ – đến');
        if (input.validTo < input.validFrom) throw new MockError('Ngày kết thúc phải sau ngày bắt đầu');
        const rule = sharedById(db, id, 'pending');
        const validity = `${formatDate(rule.validFrom)} – ${formatDate(rule.validTo)}`;
        Object.assign(rule, {
          validFrom: input.validFrom,
          validTo: input.validTo,
          approvalNote: input.note?.trim() || undefined,
          status: 'approved',
          decidedBy: actor.id,
          decidedAt: now(),
          updatedAt: now(),
        });
        notify(db, [rule.proposedBy], {
          kind: 'shared_rule_approved',
          title: `${userName(db, actor.id)} duyệt quy tắc dùng chung "${rule.name}"`,
          actorId: actor.id,
          link: `/rules/shared?id=${rule.id}`,
        });
        const newValidity = `${formatDate(rule.validFrom)} – ${formatDate(rule.validTo)}`;
        logAudit(db, {
          actorId: actor.id,
          area: 'shared_rules',
          action: 'duyệt quy tắc dùng chung',
          target: rule.name,
          before: 'Chờ duyệt',
          after: 'Đã duyệt',
          changes: [
            ...statusChange('pending', 'approved'),
            ...(validity !== newValidity
              ? [{ field: 'Hiệu lực', before: validity, after: newValidity }]
              : []),
          ],
        });
        return rule;
      }),
    ),
  rejectShared: (id, { category, note }) =>
    respond(() =>
      mockStore.write(['sharedRules', 'notifications', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (!note.trim()) throw new MockError('Nhập lý do từ chối');
        const rule = sharedById(db, id, 'pending');
        Object.assign(rule, {
          status: 'rejected',
          rejectCategory: category,
          rejectReason: note.trim(),
          decidedBy: actor.id,
          decidedAt: now(),
          updatedAt: now(),
        });
        notify(db, [rule.proposedBy], {
          kind: 'shared_rule_rejected',
          title: `${userName(db, actor.id)} từ chối quy tắc dùng chung "${rule.name}"`,
          actorId: actor.id,
          link: `/rules/shared?id=${rule.id}`,
        });
        logAudit(db, {
          actorId: actor.id,
          area: 'shared_rules',
          action: 'từ chối quy tắc dùng chung',
          target: rule.name,
          before: 'Chờ duyệt',
          after: 'Từ chối',
          changes: [
            ...statusChange('pending', 'rejected'),
            { field: 'Lý do', after: `${SHARED_REJECT_LABELS[category]} — ${note.trim()}` },
          ],
        });
        return rule;
      }),
    ),
};
