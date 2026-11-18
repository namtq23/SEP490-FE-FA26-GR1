import { Lock } from 'lucide-react';
import { Fragment } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  lockReason,
  PERMISSION_MODULE_LABELS,
  type PermissionDef,
  type RoleWithPermissions,
} from '../../services/role-permission.types';
import { groupByModule, type RolePermissionDraft } from '../../utils/role-permission-draft';

interface RolePermissionTableProps {
  roles: RoleWithPermissions[];
  permissions: PermissionDef[];
  draft: RolePermissionDraft;
  onToggle: (roleId: number, code: string, checked: boolean) => void;
  disabled?: boolean;
}

/** Ma trận quyền (hàng, nhóm theo module) × vai trò (cột); ô vàng = đổi chưa lưu. */
export function RolePermissionTable({
  roles,
  permissions,
  draft,
  onToggle,
  disabled,
}: RolePermissionTableProps) {
  const groups = groupByModule(permissions);
  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Ma trận phân quyền: quyền theo hàng, vai trò theo cột</caption>
        <thead>
          <tr>
            <th scope="col" className="px-4 text-left">
              Quyền
            </th>
            {roles.map((role) => (
              <th key={role.id} scope="col" className="w-32 px-2 text-center">
                {role.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map(([module, list]) => (
            <Fragment key={module}>
              <tr className="hover:bg-transparent">
                <th
                  scope="rowgroup"
                  colSpan={roles.length + 1}
                  className="h-auto border-b border-rule bg-sheet-2 px-4 py-1.5 text-left text-caption font-medium text-ink-2"
                >
                  {PERMISSION_MODULE_LABELS[module] ?? module}
                </th>
              </tr>
              {list.map((perm) => (
                <tr key={perm.code} className="hover:bg-transparent">
                  <th
                    scope="row"
                    className="h-auto border-b border-rule bg-transparent px-4 py-1.5 text-left font-normal tracking-normal normal-case"
                  >
                    <div className="text-table text-ink">{perm.name}</div>
                    <div className="font-mono text-caption text-ink-3">{perm.code}</div>
                  </th>
                  {roles.map((role) => {
                    const saved = role.permissions.includes(perm.code);
                    const checked = (draft[role.id] ?? role.permissions).includes(perm.code);
                    const changed = saved !== checked;
                    const label = `${role.name} · ${perm.name}`;
                    const locked = lockReason(role.code, perm.code, saved);
                    if (locked) {
                      return (
                        <td key={role.id} className="border-b border-l border-rule p-0 text-center">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span
                                tabIndex={0}
                                aria-label={`${label}: ${saved ? 'có' : 'không'} — khoá`}
                                className="inline-flex h-10 w-full items-center justify-center gap-1.5 text-ink-2 focus-visible:outline-2 focus-visible:outline-ring"
                              >
                                <Checkbox checked={saved} disabled aria-hidden tabIndex={-1} />
                                <Lock aria-hidden className="size-3.5" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>{locked}</TooltipContent>
                          </Tooltip>
                        </td>
                      );
                    }
                    return (
                      <td
                        key={role.id}
                        className={cn(
                          'relative border-b border-l border-rule p-0 text-center',
                          changed && 'bg-gold-wash outline outline-1 -outline-offset-1 outline-gold',
                        )}
                      >
                        <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center">
                          <Checkbox
                            checked={checked}
                            disabled={disabled}
                            onCheckedChange={(v) => onToggle(role.id, perm.code, v === true)}
                            aria-label={`${label}${changed ? ' (đã đổi, chưa lưu)' : ''}`}
                          />
                        </label>
                        {changed && (
                          <span
                            aria-hidden
                            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-gold"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
