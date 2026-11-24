import { now } from '@/lib/clock';
import { approverIds, notify, userName } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import { scoreDelta, unscoredCount, verdictOf, weightedScore } from '../utils/survey-score';
import type { SurveyService } from './survey.service';
import type { Survey, SurveyCriterion } from './survey.types';

function previousOf(
  db: Readonly<MockDb>,
  supplierId: string,
  beforeDate: string,
  excludeId?: string,
): Survey | null {
  return (
    db.surveys
      .filter(
        (s) =>
          s.supplierId === supplierId &&
          s.id !== excludeId &&
          s.status !== 'draft' &&
          s.surveyDate <= beforeDate,
      )
      .sort((a, b) => b.surveyDate.localeCompare(a.surveyDate))[0] ?? null
  );
}

const fullName = (db: Readonly<MockDb>, id: string | undefined) =>
  id ? db.users.find((u) => u.id === id)?.name : undefined;

function draftOf(db: MockDb, id: string): Survey {
  const survey = byId(db.surveys, id, 'phiếu khảo sát');
  if (survey.status !== 'draft') throw new MockError('Phiếu đã nộp — chỉ đọc', 'read_only');
  return survey;
}

function criteriaForSurvey(db: Readonly<MockDb>, survey: Survey): SurveyCriterion[] {
  const base = [...db.surveyCriteria].sort((a, b) => a.sortOrder - b.sortOrder);
  const custom = (survey.scores || [])
    .filter((s) => s.isCustom || !base.some((b) => b.id === s.criterionId))
    .map((s, idx) => ({
      id: s.criterionId,
      code: `CUSTOM_${idx + 1}`,
      name: s.criterionName || 'Tiêu chí tuỳ chọn',
      detail: s.criterionDetail,
      sortOrder: 100 + idx,
      isCustom: true,
    }));
  return [...base, ...custom];
}

export const surveyMock: SurveyService = {
  listBySupplier: (supplierId) =>
    respond(() =>
      mockStore.read((db) =>
        db.surveys
          .filter((s) => s.supplierId === supplierId)
          .sort((a, b) => b.surveyDate.localeCompare(a.surveyDate))
          .map((survey) => {
            const surveyCriteria = criteriaForSurvey(db, survey);
            const score = weightedScore(survey.scores, surveyCriteria);
            const prev = previousOf(db, supplierId, survey.surveyDate, survey.id);
            const prevCriteria = prev ? criteriaForSurvey(db, prev) : surveyCriteria;
            return {
              survey,
              surveyorName: db.users.find((u) => u.id === survey.surveyorId)?.name ?? '',
              score,
              verdict: score === null ? null : verdictOf(score),
              delta: scoreDelta(score, prev ? weightedScore(prev.scores, prevCriteria) : null),
            };
          }),
      ),
    ),
  get: (id) =>
    respond(() =>
      mockStore.read((db) => {
        const survey = byId(db.surveys as Survey[], id, 'phiếu khảo sát');
        const previous = previousOf(db, survey.supplierId, survey.surveyDate, survey.id);
        const criteria = criteriaForSurvey(db, survey);
        return {
          survey,
          supplierName: db.suppliers.find((s) => s.id === survey.supplierId)?.name ?? '',
          criteria,
          previous,
          surveyorName: fullName(db, survey.surveyorId) ?? '',
          reviewerName: fullName(db, survey.reviewerId),
          previousSurveyorName: fullName(db, previous?.surveyorId),
        };
      }),
    ),
  prepare: (supplierId) =>
    respond(() =>
      mockStore.read((db) => {
        const previous = previousOf(db, supplierId, '9999-12-31');
        return {
          supplierName: db.suppliers.find((s) => s.id === supplierId)?.name ?? '',
          criteria: [...db.surveyCriteria].sort((a, b) => a.sortOrder - b.sortOrder),
          previous,
          previousSurveyorName: fullName(db, previous?.surveyorId),
        };
      }),
    ),
  listCriteria: () => respond(() => mockStore.read((db) => db.surveyCriteria)),
  create: (input) =>
    respond(() =>
      mockStore.write(['surveys'], (db) => {
        const stamp = now();
        const survey: Survey = {
          ...input,
          id: newId('sv'),
          surveyorId: requireActor(db).id,
          status: 'draft',
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.surveys.push(survey);
        return survey;
      }),
    ),
  update: (id, input) =>
    respond(() =>
      mockStore.write(['surveys'], (db) => {
        const survey = draftOf(db, id);
        Object.assign(survey, input, { updatedAt: now() });
        return survey;
      }),
    ),
  submit: (id) =>
    respond(() =>
      mockStore.write(['surveys', 'notifications'], (db) => {
        const actor = requireActor(db);
        const survey = draftOf(db, id);
        const left = unscoredCount(survey.scores, db.surveyCriteria);
        if (left > 0) throw new MockError(`Còn ${left} tiêu chí chưa chấm`);
        Object.assign(survey, { status: 'submitted', submittedAt: now(), updatedAt: now() });
        const supplier = db.suppliers.find((s) => s.id === survey.supplierId);
        notify(
          db,
          approverIds(db, 'hotel').filter((uid) => db.users.find((u) => u.id === uid)?.role === 'manager'),
          {
            kind: 'survey_submitted',
            title: `${userName(db, actor.id)} nộp phiếu khảo sát ${supplier?.name ?? ''}`,
            actorId: actor.id,
            link: `/suppliers/${survey.supplierId}/surveys/${survey.id}`,
          },
        );
        return survey;
      }),
    ),
  review: (id, comment) =>
    respond(() =>
      mockStore.write(['surveys', 'notifications'], (db) => {
        const actor = requireActor(db);
        if (!comment.trim()) throw new MockError('Nhập nhận xét');
        const survey = byId(db.surveys, id, 'phiếu khảo sát');
        if (survey.status !== 'submitted') throw new MockError('Phiếu không ở trạng thái Đã nộp');
        Object.assign(survey, {
          status: 'reviewed',
          reviewerId: actor.id,
          reviewedAt: now(),
          reviewComment: comment,
          updatedAt: now(),
        });
        const supplier = db.suppliers.find((s) => s.id === survey.supplierId);
        notify(db, [survey.surveyorId], {
          kind: 'survey_reviewed',
          title: `${userName(db, actor.id)} nhận xét phiếu khảo sát ${supplier?.name ?? ''}`,
          actorId: actor.id,
          link: `/suppliers/${survey.supplierId}/surveys/${survey.id}`,
        });
        return survey;
      }),
    ),
};
