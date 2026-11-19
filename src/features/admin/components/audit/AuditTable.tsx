import { Check, X } from 'lucide-react';
import { Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import { formatTime } from '@/lib/format';
import { ROLE_LABELS } from '@/lib/labels';
import type { User } from '../../services/user.types';
import { AUDIT_AREA_LABELS, type AuditLog } from '../../services/audit.types';
import { groupByDay } from '../../utils/audit-view';
import { AuditChanges } from './AuditChanges';
import { USE_MOCK } from '@/lib/config';

interface AuditTableProps {
  logs: AuditLog[];
  users: Map<string, User>;
}

/** BE chỉ ghi thao tác thành công (trigger audit_log), nên cột/bộ lọc Kết quả chỉ có nghĩa ở chế độ mock. */
export const SHOW_RESULT = USE_MOCK;

function ResultBadge({ log }: { log: AuditLog }) {
  if (log.result === 'blocked') {
    return (
      <div className="grid gap-0.5">
        <Badge variant="danger" className="gap-1">
          <X aria-hidden /> Bị chặn
        </Badge>
        {log.reason && <span className="text-caption text-danger">{log.reason}</span>}
      </div>
    );
  }
  return (
    <Badge variant="success" className="gap-1">
      <Check aria-hidden /> Thành công
    </Badge>
  );
}

/** Nhật ký nhóm theo ngày (S28): lúc · người · khu vực · hành động · thay đổi (cũ → mới) · kết quả. */
export function AuditTable({ logs, users }: AuditTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Nhật ký thay đổi dữ liệu và quyền</caption>
        <thead>
          <tr>
            <th scope="col" className="w-16 px-3 text-left">
              Lúc
            </th>
            <th scope="col" className="w-48 px-3 text-left">
              Người
            </th>
            <th scope="col" className="w-36 px-3 text-left">
              Khu vực
            </th>
            <th scope="col" className="px-3 text-left">
              Hành động
            </th>
            <th scope="col" className="px-3 text-left">
              Thay đổi (cũ → mới)
            </th>
            {SHOW_RESULT && (
              <th scope="col" className="w-32 px-3 text-left">
                Kết quả
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {groupByDay(logs).map((group) => (
            <Fragment key={group.date}>
              <tr className="hover:bg-transparent">
                <th
                  scope="colgroup"
                  colSpan={SHOW_RESULT ? 6 : 5}
                  className="h-8 bg-sheet-2 px-3 text-left font-serif text-table font-semibold tracking-normal text-ink normal-case"
                >
                  {group.label}
                </th>
              </tr>
              {group.rows.map((log) => {
                const actor = users.get(log.actorId);
                return (
                  <tr key={log.id} className="align-top">
                    <td className="num px-3 py-2 text-ink-2">{formatTime(log.at)}</td>
                    <td className="px-3 py-2">
                      <div className="text-ink">
                        {actor?.name ??
                          log.actorName ??
                          (log.actorId === 'system' ? 'Hệ thống' : log.actorId)}
                      </div>
                      {actor && <div className="text-caption text-ink-3">{ROLE_LABELS[actor.role]}</div>}
                    </td>
                    <td className="px-3 py-2 text-ink-2">{AUDIT_AREA_LABELS[log.area]}</td>
                    <td className="px-3 py-2">
                      <div className="text-ink first-letter:uppercase">{log.action}</div>
                      {log.target && <div className="text-caption text-ink-2">{log.target}</div>}
                    </td>
                    <td className="px-3 py-2">
                      <AuditChanges log={log} />
                    </td>
                    {SHOW_RESULT && (
                      <td className="px-3 py-2">
                        <ResultBadge log={log} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
