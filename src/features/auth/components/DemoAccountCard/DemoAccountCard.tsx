import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { User } from '@/features/admin/services/user.types';
import { initials } from '../../utils/initials';

interface DemoAccountCardProps {
  user: User;
  /** "Vào: Việc của tôi" / "Vào: Người dùng". */
  destination: string;
  onSelect: (user: User) => void;
  pending?: boolean;
}

const STATUS_NOTE: Record<User['status'], string> = {
  active: '',
  locked: 'Tài khoản đang bị khoá',
  inactive: 'Tài khoản đã ngưng hoạt động',
};

/** Thẻ tài khoản demo (demo-account-card): bấm hoặc Enter → vào trang đích của vai trò. Bị khoá/ngưng hiện mờ. */
export function DemoAccountCard({ user, destination, onSelect, pending }: DemoAccountCardProps) {
  const disabled = user.status !== 'active';
  const card = (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() => onSelect(user)}
      aria-describedby={disabled ? `status-${user.id}` : undefined}
      className={cn(
        'flex w-full items-start gap-3 rounded-md border border-rule bg-sheet p-4 text-left transition-colors',
        'hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-rule',
      )}
    >
      <Avatar className="size-10">
        <AvatarFallback className="bg-primary-wash font-semibold text-primary-ink">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block text-body font-semibold text-ink">{user.name}</span>
        <span className="block text-caption text-ink-2">
          {ROLE_LABELS[user.role]}
          {user.department
            ? ` · ${DEPARTMENT_LABELS[user.department]}`
            : user.title
              ? ` · ${user.title}`
              : ''}
        </span>
        <span className="mt-1 block text-caption text-ink-3">Vào: {destination}</span>
        {disabled && (
          <span id={`status-${user.id}`} className="sr-only">
            {STATUS_NOTE[user.status]}
          </span>
        )}
      </span>
    </button>
  );
  if (!disabled) return card;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="block">{card}</span>
      </TooltipTrigger>
      <TooltipContent>{STATUS_NOTE[user.status]}</TooltipContent>
    </Tooltip>
  );
}
