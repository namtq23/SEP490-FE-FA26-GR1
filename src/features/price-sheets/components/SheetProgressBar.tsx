import { clsx } from 'clsx';
import { Check, ChevronRight, Lock } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { SheetProgress } from '../utils/sheet-progress';
import { submitLabel, type SubmitCheck } from '../utils/sheet-status';

interface SheetProgressBarProps {
  supplierName: string;
  contract: ContractView;
  seasonName: string;
  progress: SheetProgress;
  /** Đã gửi (Chờ duyệt / Đã duyệt / Hết hiệu lực). */
  submitted: boolean;
  submitCheck: SubmitCheck;
  /** Gửi là có hiệu lực luôn (quyền price_sheet.submit_direct). */
  submitDirect: boolean;
  onJumpNext: () => void;
}

function Done({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-1.5 text-ink-2" tabIndex={0}>
          <Check aria-hidden className="size-3.5 text-primary" />
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>Đã có giá — tạo bảng mới để đổi</TooltipContent>
    </Tooltip>
  );
}

/** Thanh tiến độ dính đầu Trình nhập: NCC › HĐ › Mùa › Nhập giá x/y › Gửi duyệt (EXPERIENCE › SheetProgress). */
export function SheetProgressBar(p: SheetProgressBarProps) {
  const complete = p.progress.total > 0 && p.progress.filled === p.progress.total;
  const steps: ReactNode[] = [
    <Done key="ncc">Nhà cung cấp · {p.supplierName}</Done>,
    <span key="hd" className="inline-flex items-center gap-2">
      <Done>
        HĐ · <span className="font-mono text-mono">{p.contract.code}</span>
      </Done>
      {p.contract.status !== 'active' && (
        <StatusBadge
          entity="contract"
          status={p.contract.status}
          suffix={p.contract.status === 'expiring' ? `· còn ${p.contract.daysLeft} ngày` : undefined}
        />
      )}
    </span>,
    <Done key="mua">Mùa · {p.seasonName}</Done>,
    <button
      key="nhap"
      type="button"
      onClick={p.onJumpNext}
      disabled={complete}
      className={clsx(
        'inline-flex items-center gap-1.5 border-b-2 pb-0.5 font-semibold',
        complete ? 'border-transparent text-ink-2' : 'border-primary text-ink hover:text-primary-ink',
      )}
      aria-label={
        complete
          ? `Nhập giá ${p.progress.filled}/${p.progress.total} ô — đủ`
          : `Nhập giá ${p.progress.filled}/${p.progress.total} ô — tới ô trống kế tiếp`
      }
    >
      {complete && <Check aria-hidden className="size-3.5 text-primary" />}
      Nhập giá {p.progress.filled}/{p.progress.total}
    </button>,
    <span
      key="gui"
      className={clsx(
        'inline-flex items-center gap-1.5',
        p.submitted ? 'text-ink-2' : p.submitCheck.ok ? 'text-primary-ink' : 'text-ink-3',
      )}
    >
      {p.submitted ? (
        <Check aria-hidden className="size-3.5 text-primary" />
      ) : (
        !p.submitCheck.ok && <Lock aria-hidden className="size-3.5" />
      )}
      {submitLabel(p.submitDirect, false)}
    </span>,
  ];
  return (
    <nav aria-label="Tiến độ bảng giá" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-table">
      {steps.map((step, i) => (
        <Fragment key={i}>
          {i > 0 && <ChevronRight aria-hidden className="size-3.5 text-ink-3" />}
          {step}
        </Fragment>
      ))}
    </nav>
  );
}
