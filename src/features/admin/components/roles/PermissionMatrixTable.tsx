import { ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import {
  AREA_LEVELS,
  isLockedCell,
  PERMISSION_AREAS,
  type PermissionArea,
  type PermissionLevel,
  type PermissionMatrix,
} from '@/lib/permission-matrix';
import type { Role } from '@/types/common';
import { PermissionCell } from './PermissionCell';

interface PermissionMatrixTableProps {
  saved: PermissionMatrix;
  draft: PermissionMatrix;
  onChange: (role: Role, area: PermissionArea, level: PermissionLevel) => void;
}

/** Ma trận khu vực × 5 vai trò (PermissionMatrix). Hàng theo roles-permissions.md. */
export function PermissionMatrixTable({ saved, draft, onChange }: PermissionMatrixTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Ma trận phân quyền: khu vực theo hàng, vai trò theo cột</caption>
        <thead>
          <tr>
            <th scope="col" className="px-4 text-left">
              Khu vực
            </th>
            {ROLE_ORDER.map((role) => (
              <th key={role} scope="col" className="w-36 px-2 text-center">
                {ROLE_LABELS[role]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSION_AREAS.map(({ area, label, note }) => (
            <tr key={area} className="hover:bg-transparent">
              <th
                scope="row"
                className="h-auto border-b border-rule bg-transparent px-4 py-1.5 text-left font-normal tracking-normal normal-case"
              >
                <div className="text-table text-ink">{label}</div>
                {note && <div className="text-caption text-ink-3">{note}</div>}
              </th>
              {ROLE_ORDER.map((role) => (
                <td key={role} className="border-l border-rule p-0 text-center">
                  <PermissionCell
                    label={`${ROLE_LABELS[role]} · ${label}`}
                    value={draft[role][area]}
                    saved={saved[role][area]}
                    options={AREA_LEVELS[area]}
                    locked={isLockedCell(role, area)}
                    onChange={(level) => onChange(role, area, level)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
