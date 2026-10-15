import { rangesOverlap } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { Id, ISODate, ISODateTime } from '@/types/common';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';
import type { Season } from '@/features/settings/services/catalog.types';
import type { ContractStatus } from '@/features/suppliers/services/contract.types';
import type { TaskItem } from '../services/dashboard.types';
import { sortTasks, whenText } from './task-helpers';

/** Bảng giá thuộc bộ phận, đã nối tên NCC/mùa và tiến độ. */
export interface SheetFact {
  id: Id;
  supplierName: string;
  seasonName: string;
  status: PriceSheetStatus;
  createdBy: Id;
  submittedBy?: Id;
  updatedAt: ISODateTime;
  filled: number;
  total: number;
  returnInfo?: { reasonLabel: string; note: string; byName: string; at: ISODateTime; flaggedCount: number };
}

export interface ContractFact {
  id: Id;
  code: string;
  supplierId: Id;
  supplierName: string;
  status: ContractStatus;
  validFrom: ISODate;
  validTo: ISODate;
}

export interface MissingSheet {
  contract: ContractFact;
  season: Pick<Season, 'id' | 'name' | 'startDate' | 'endDate'>;
  /** Mùa đang diễn ra (không phải mùa kế tiếp). */
  current: boolean;
}

export interface SurveyDraftFact {
  id: Id;
  supplierId: Id;
  supplierName: string;
  surveyDate: ISODate;
  scored: number;
  total: number;
  updatedAt: ISODateTime;
}

/** Mùa hiện tại (chứa `day`) và mùa kế tiếp — theo ngày bắt đầu. */
export function currentAndNextSeasons<S extends Pick<Season, 'startDate' | 'endDate'>>(
  seasons: S[],
  day: ISODate,
): S[] {
  return [...seasons]
    .filter((s) => s.endDate >= day)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 2);
}

/**
 * HĐ Hiệu lực / Sắp hết hạn chưa có bảng giá cho mùa hiện tại hoặc kế tiếp (mùa phải giao hiệu lực HĐ).
 * `sheetKeys` = tập "contractId:seasonId" đã có bảng (mọi trạng thái).
 */
export function findMissingSheets(
  contracts: ContractFact[],
  seasons: MissingSheet['season'][],
  sheetKeys: Set<string>,
  day: ISODate,
): MissingSheet[] {
  const upcoming = currentAndNextSeasons(seasons, day);
  const out: MissingSheet[] = [];
  for (const contract of contracts) {
    if (contract.status !== 'active' && contract.status !== 'expiring') continue;
    for (const season of upcoming) {
      if (!rangesOverlap(contract.validFrom, contract.validTo, season.startDate, season.endDate)) continue;
      if (sheetKeys.has(`${contract.id}:${season.id}`)) continue;
      out.push({ contract, season, current: season.startDate <= day });
    }
  }
  return out;
}

const firstSentence = (text: string) => text.split(/(?<=[.;])\s/)[0].replace(/[.;]$/, '');

/** Nhân viên giá: bị trả về (đầu) · nháp dở · phiếu khảo sát nháp; tách riêng HĐ chưa có giá mùa mới. */
export function staffWork(input: {
  sheets: SheetFact[];
  missing: MissingSheet[];
  surveys: SurveyDraftFact[];
  userId: Id;
  day: ISODate;
}): { todo: TaskItem[]; missing: TaskItem[] } {
  const { sheets, userId, day } = input;
  const mine = (s: SheetFact) => s.createdBy === userId || s.submittedBy === userId;
  const todo: TaskItem[] = [];
  sheets
    .filter((s) => s.status === 'returned' && s.returnInfo && mine(s))
    .forEach((s) => {
      const r = s.returnInfo!;
      const flagged = r.flaggedCount ? ` · ${r.flaggedCount} ô bị gắn` : '';
      todo.push({
        id: `ret-${s.id}`,
        kind: 'sheet_returned',
        title: `${s.supplierName} — ${s.seasonName}`,
        status: { entity: 'priceSheet', status: 'returned' },
        reason: `${r.note ? firstSentence(r.note) : r.reasonLabel} — ${r.byName}, ${whenText(r.at, day)}${flagged}`,
        urgency: 'danger',
        action: { label: 'Sửa và gửi lại', to: `/price-sheets/${s.id}` },
        at: r.at,
      });
    });
  sheets
    .filter((s) => s.status === 'draft' && s.createdBy === userId)
    .forEach((s) =>
      todo.push({
        id: `draft-${s.id}`,
        kind: 'sheet_draft',
        title: `${s.supplierName} — ${s.seasonName}`,
        status: { entity: 'priceSheet', status: 'draft' },
        reason: `Đã nhập ${s.filled}/${s.total} ô · sửa lần cuối ${whenText(s.updatedAt, day)}`,
        progress: { filled: s.filled, total: s.total },
        urgency: 'normal',
        action: { label: 'Tiếp tục nhập', to: `/price-sheets/${s.id}` },
        at: s.updatedAt,
      }),
    );
  input.surveys.forEach((s) =>
    todo.push({
      id: `sv-${s.id}`,
      kind: 'survey_draft',
      title: `Phiếu khảo sát ${s.supplierName}`,
      status: { entity: 'survey', status: 'draft' },
      reason: `Ngày khảo sát ${formatDate(s.surveyDate)} · đã chấm ${s.scored}/${s.total} tiêu chí`,
      urgency: 'normal',
      action: { label: 'Tiếp tục chấm', to: `/suppliers/${s.supplierId}/surveys/${s.id}` },
      at: s.updatedAt,
    }),
  );
  const missing = input.missing
    .sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        a.contract.supplierName.localeCompare(b.contract.supplierName, 'vi'),
    )
    .map(({ contract, season, current }): TaskItem => ({
      id: `missing-${contract.id}-${season.id}`,
      kind: 'contract_missing_sheet',
      title: contract.supplierName,
      code: contract.code,
      reason: `HĐ ${contract.status === 'expiring' ? 'sắp hết hạn' : 'hiệu lực'} chưa có giá mùa ${season.name}${current ? ' (đang diễn ra)' : ''}`,
      urgency: current ? 'warning' : 'normal',
      action: {
        label: 'Tạo bảng giá',
        to: `/price-sheets/new?supplierId=${contract.supplierId}&contractId=${contract.id}&seasonId=${season.id}`,
      },
    }));
  return { todo: sortTasks(todo), missing };
}
