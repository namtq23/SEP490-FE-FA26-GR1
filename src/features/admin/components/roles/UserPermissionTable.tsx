import { Check, Lock, Minus, RotateCcw } from 'lucide-react';
import { Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  ADMIN_PERMISSION_CODE,
  PERMISSION_MODULE_LABELS,
  type PermissionDef,
} from '../../services/role-permission.types';
import { EFFECT_LABELS, type PermissionEffect } from '../../services/user-permission.types';
import { groupByModule } from '../../utils/role-permission-draft';
import type { UserPermissionDraft } from '../../utils/user-permission-draft';

interface UserPermissionTableProps {
  permissions: PermissionDef[];
  rolePermissions: string[];
  /** Quyền riêng đang lưu. */
  saved: UserPermissionDraft;
  draft: UserPermissionDraft;
  onToggle: (code: string, checked: boolean) => void;
  onReset: (code: string) => void;
  disabled?: boolean;
}

const ADMIN_LOCK = 'Quyền quản trị người dùng chỉ cấp hoặc bỏ qua vai trò Quản trị';

function EffectBadge({ effect }: { effect: PermissionEffect }) {
  return <Badge variant={effect === 'GRANT' ? 'success' : 'danger'}>{EFFECT_LABELS[effect]}</Badge>;
}

/** Quyền (hàng) × [Từ vai trò · Quyền riêng · Có quyền]; ô vàng = đổi chưa lưu. */
export function UserPermissionTable({
  permissions,
  rolePermissions,
  saved,
  draft,
  onToggle,
  onReset,
  disabled,
}: UserPermissionTableProps) {
  const groups = groupByModule(permissions);
  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Quyền của người dùng: từ vai trò, quyền riêng và quyền hiệu lực</caption>
        <thead>
          <tr>
            <th scope="col" className="px-4 text-left">
              Quyền
            </th>
            <th scope="col" className="w-28 px-2 text-center">
              Từ vai trò
            </th>
            <th scope="col" className="w-40 px-2 text-center">
              Quyền riêng
            </th>
            <th scope="col" className="w-28 px-2 text-center">
              Có quyền
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([module, list]) => (
            <Fragment key={module}>
              <tr className="hover:bg-transparent">
                <th
                  scope="rowgroup"
                  colSpan={4}
                  className="h-auto border-b border-rule bg-sheet-2 px-4 py-1.5 text-left text-caption font-medium text-ink-2"
                >
                  {PERMISSION_MODULE_LABELS[module] ?? module}
                </th>
              </tr>
              {list.map((perm) => {
                const fromRole = rolePermissions.includes(perm.code);
                const effect = draft[perm.code];
                const changed = saved[perm.code] !== effect;
                const checked = effect ? effect === 'GRANT' : fromRole;
                const locked = perm.code === ADMIN_PERMISSION_CODE;
                return (
                  <tr key={perm.code} className="hover:bg-transparent">
                    <th
                      scope="row"
                      className="h-auto border-b border-rule bg-transparent px-4 py-1.5 text-left font-normal tracking-normal normal-case"
                    >
                      <div className="text-table text-ink">{perm.name}</div>
                      <div className="font-mono text-caption text-ink-3">{perm.code}</div>
                    </th>
                    <td className="border-b border-l border-rule text-center text-ink-2">
                      {fromRole ? (
                        <Check aria-label="Vai trò có" className="inline size-4" />
                      ) : (
                        <Minus aria-label="Vai trò không có" className="inline size-4 text-ink-3" />
                      )}
                    </td>
                    <td
                      className={cn(
                        'border-b border-l border-rule px-2 text-center',
                        changed && 'bg-gold-wash outline outline-1 -outline-offset-1 outline-gold',
                      )}
                    >
                      <span className="inline-flex items-center gap-1">
                        {effect ? (
                          <EffectBadge effect={effect} />
                        ) : (
                          <span className="text-caption text-ink-3">—</span>
                        )}
                        {effect && !disabled && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            onClick={() => onReset(perm.code)}
                            aria-label={`${perm.name}: về theo vai trò`}
                            title="Về theo vai trò"
                          >
                            <RotateCcw aria-hidden className="size-3.5" />
                          </Button>
                        )}
                      </span>
                    </td>
                    <td className="border-b border-l border-rule p-0 text-center">
                      {locked ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              tabIndex={0}
                              aria-label={`${perm.name}: ${fromRole ? 'có' : 'không'} — khoá`}
                              className="inline-flex h-10 w-full items-center justify-center gap-1.5 text-ink-2 focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <Checkbox checked={fromRole} disabled aria-hidden tabIndex={-1} />
                              <Lock aria-hidden className="size-3.5" />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>{ADMIN_LOCK}</TooltipContent>
                        </Tooltip>
                      ) : (
                        <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center">
                          <Checkbox
                            checked={checked}
                            disabled={disabled}
                            onCheckedChange={(v) => onToggle(perm.code, v === true)}
                            aria-label={`${perm.name}${changed ? ' (đã đổi, chưa lưu)' : ''}`}
                          />
                        </label>
                      )}
                    </td>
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
