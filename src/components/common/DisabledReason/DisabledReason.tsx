import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/**
 * Nút bị chặn vì trạng thái → hiện vô hiệu kèm tooltip lý do (EXPERIENCE › Permission-aware UI).
 * Bọc span có focus vì nút disabled không nhận hover/focus.
 */
export function DisabledReason({ reason, children }: { reason: string | null; children: ReactNode }) {
  if (!reason) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label={reason}
          className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-ring"
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}
