import type { ReactNode } from 'react';
import { GitBranch, History, MoreHorizontal, Save, Send } from 'lucide-react';
import { DisabledReason } from '@/components/common/DisabledReason';
import { PageHeader } from '@/components/common/PageHeader';
import { SaveIndicator, type SaveState } from '@/components/common/SaveIndicator';
import { StatusStamp } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import { submitLabel, type SubmitCheck } from '../../utils/sheet-status';

interface EditorHeaderProps {
  detail: PriceSheetDetail;
  editable: boolean;
  canEdit: boolean;
  save: { state: SaveState; savedAt?: string; onRetry: () => void };
  submitCheck: SubmitCheck;
  /** Gửi là có hiệu lực luôn (quyền price_sheet.submit_direct). */
  submitDirect: boolean;
  submitting: boolean;
  creatingVersion: boolean;
  onSaveDraft: () => void;
  onSubmit: () => void;
  onNewVersion: () => void;
  onVersions: () => void;
  /** Công cụ nhập liệu (Sao chép từ mùa… · Nhập Excel · Xuất Excel). */
  tools?: ReactNode;
}

/** Đầu Trình nhập: tên NCC serif + mã HĐ mono + mùa + con dấu; Lưu nháp · Gửi duyệt · ⋯. */
export function EditorHeader(p: EditorHeaderProps) {
  const { sheet, supplier, contract, addendum, season } = p.detail;
  const resubmit = sheet.status === 'returned';
  return (
    <PageHeader
      actionsClassName="max-w-full"
      title={supplier.name}
      code={
        <>
          {/* Phiên bản bảng giá đi liền mã HĐ ("HD-2026-0013 v2"), đứng rời cuối dòng dễ bị đọc nhầm là version của mùa. */}
          {contract.code} v{sheet.version}
          {/* HĐ nguyên tắc: nói rõ đang nhập giá cho đợt offer (phụ lục) nào, không phải cho cả HĐ. */}
          {addendum && ` · ${addendum.number} v${addendum.version}`}
        </>
      }
      status={
        <>
          <span className="text-table text-ink-2">{season.name}</span>
          <StatusStamp entity="priceSheet" status={sheet.status} />
        </>
      }
      actions={
        <>
          {p.tools}
          {p.editable && (
            <SaveIndicator state={p.save.state} savedAt={p.save.savedAt} onRetry={p.save.onRetry} />
          )}
          {p.editable && (
            <Button variant="outline" onClick={p.onSaveDraft} aria-keyshortcuts="Control+S">
              <Save aria-hidden />
              Lưu nháp
            </Button>
          )}
          {p.editable && (
            <DisabledReason reason={p.submitCheck.ok ? null : p.submitCheck.reason}>
              <Button disabled={!p.submitCheck.ok || p.submitting} onClick={p.onSubmit}>
                <Send aria-hidden />
                {submitLabel(p.submitDirect, resubmit)}
              </Button>
            </DisabledReason>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Thao tác khác">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={p.onVersions}>
                <History aria-hidden />
                Lịch sử phiên bản
              </DropdownMenuItem>
              {sheet.status === 'approved' && p.canEdit && (
                <DropdownMenuItem disabled={p.creatingVersion} onSelect={p.onNewVersion}>
                  <GitBranch aria-hidden />
                  Tạo phiên bản mới
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
  );
}
