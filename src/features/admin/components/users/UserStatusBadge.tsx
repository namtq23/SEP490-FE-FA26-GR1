import { CircleHelp } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { USER_STATUS_DESCRIPTIONS, USER_STATUS_LABELS, type UserStatus } from '../../services/user.types';

const ORDER: UserStatus[] = ['active', 'locked', 'inactive'];

/** Nhãn trạng thái người dùng; rê chuột (hoặc Tab tới) để xem nghĩa của trạng thái. */
export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="inline-flex cursor-help rounded-full focus-visible:outline-2 focus-visible:outline-ring"
        >
          <StatusBadge entity="user" status={status} />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{USER_STATUS_DESCRIPTIONS[status]}</TooltipContent>
    </Tooltip>
  );
}

/** Tiêu đề cột "Trạng thái" kèm dấu ? giải thích cả 3 trạng thái. */
export function UserStatusHeader() {
  return (
    <span className="inline-flex items-center gap-1">
      Trạng thái
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Giải thích các trạng thái tài khoản"
            className="inline-flex text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
            onClick={(e) => e.stopPropagation()}
          >
            <CircleHelp aria-hidden className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-sm">
          <dl className="flex flex-col gap-1.5 text-left normal-case">
            {ORDER.map((s) => (
              <div key={s}>
                <dt className="font-semibold">{USER_STATUS_LABELS[s]}</dt>
                <dd>{USER_STATUS_DESCRIPTIONS[s]}</dd>
              </div>
            ))}
          </dl>
        </TooltipContent>
      </Tooltip>
    </span>
  );
}
