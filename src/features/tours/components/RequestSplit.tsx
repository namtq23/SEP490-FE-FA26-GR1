import type { ReactNode } from 'react';
import { ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RequestReferencePanel } from '@/features/tour-requests/components/RequestReferencePanel';
import type { RequestPanelState } from '../hooks/use-request-panel';
import s from './RequestSplit.module.css';

export function RequestPanelButton({ panel }: { panel: RequestPanelState }) {
  if (!panel.requestId) return null;
  return (
    <Button
      type="button"
      variant={panel.open ? 'secondary' : 'outline'}
      aria-pressed={panel.open}
      onClick={() => panel.setOpen(!panel.open)}
      title="Xem yêu cầu, lịch trình và khách sạn khách gửi bên cạnh để đối chiếu"
    >
      <ClipboardList aria-hidden className="size-4" />
      {panel.open ? 'Ẩn yêu cầu khách' : 'Yêu cầu khách'}
    </Button>
  );
}

/** Nội dung trang + ngăn yêu cầu khách bên phải (màn hẹp: xuống dưới). */
export function RequestSplit({
  panel,
  highlightDay,
  children,
}: {
  panel: RequestPanelState;
  highlightDay?: number;
  children: ReactNode;
}) {
  if (!panel.open || !panel.requestId) return <>{children}</>;
  return (
    <div className={s.split}>
      <div className={s.main}>{children}</div>
      <aside className={s.aside}>
        <RequestReferencePanel
          requestId={panel.requestId}
          highlightDay={highlightDay}
          onClose={() => panel.setOpen(false)}
        />
      </aside>
    </div>
  );
}
