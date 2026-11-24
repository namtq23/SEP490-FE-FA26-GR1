import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useApiQuotation } from '../../hooks/use-api-quotation';
import type {
  BackendQuotationDetail,
  BackendQuotationItem,
  BackendQuotationOption,
} from '../../services/quotation-detail.api';
import type { QuotationCommand } from '../../services/quotation-workspace.api';
import { ApiHeaderForm } from './ApiHeaderForm';
import { DayPlaceFormFields } from './DayPlaceFormFields';
import { ApiItemForm } from './ApiItemForm';
import { ApiOptionForm } from './ApiOptionForm';
import { FormField, WorkspaceForm } from './WorkspaceForm';
import { VersionReasonForm } from './VersionReasonForm';
import type { SendCheckIssue } from '../../services/quotation-send-check.api';
import { ApiSendCheckDialog } from './ApiSendCheckDialog';
import { ApiEmailDialog } from './ApiEmailDialog';

type Editor =
  | { kind: 'header' | 'option' | 'cancel' | 'review' | 'confirm' }
  | { kind: 'add'; dayNumber?: number; serviceCategory?: string }
  | {
      kind: 'day';
      dayNumber: number;
      title: string;
      description: string | null;
      administrativeAreaId?: number | null;
      nights?: number;
    }
  | { kind: 'item' | 'remove'; item: BackendQuotationItem }
  | { kind: 'optionItems'; option: BackendQuotationOption }
  | { kind: 'send' | 'versions' | 'apply' | 'email' }
  | { kind: 'submitApproval' | 'withdrawApproval' | 'approve' | 'reject' };

export function useApiWorkspaceControls(
  id: string,
  detail: BackendQuotationDetail,
  /** UC-Q03: bấm một mục trong hộp kiểm tra trước khi gửi → cuộn tới dòng/ngày gây ra. */
  onJump?: (issue: SendCheckIssue) => void,
) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const mutation = useApiQuotation(id);
  const navigate = useNavigate();
  const close = () => {
    if (!mutation.isPending) {
      setEditor(null);
      mutation.reset();
    }
  };
  const run = (command: QuotationCommand) =>
    mutation.mutate(command, {
      onSuccess: (next) => {
        setEditor(null);
        if (next.id !== id) void navigate(`/quotes/${next.id}`);
      },
    });
  const props = { detail, pending: mutation.isPending, error: mutation.error, close };
  let dialog = null;
  if (editor?.kind === 'header')
    dialog = <ApiHeaderForm {...props} save={(input) => run({ kind: 'header', input })} />;
  if (editor?.kind === 'add' || editor?.kind === 'item') {
    const item = editor.kind === 'item' ? editor.item : undefined;
    dialog = (
      <ApiItemForm
        {...props}
        item={item}
        initialDay={editor.kind === 'add' ? editor.dayNumber : undefined}
        initialCategory={editor.kind === 'add' ? editor.serviceCategory : undefined}
        save={(input, optionIds) =>
          run(item ? { kind: 'item', itemId: item.id, input } : { kind: 'add', input, optionIds })
        }
      />
    );
  }
  if (editor?.kind === 'option' || editor?.kind === 'optionItems') {
    dialog = (
      <ApiOptionForm
        {...props}
        option={editor.kind === 'optionItems' ? editor.option : undefined}
        save={run}
      />
    );
  }
  if (editor?.kind === 'day')
    dialog = (
      <WorkspaceForm
        title={`Ngày ${editor.dayNumber}`}
        description="Lưu tên và ghi chú của ngày trong lịch trình báo giá."
        {...props}
        submit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          run({
            kind: 'day',
            dayNumber: editor.dayNumber,
            title: String(data.get('title')).trim(),
            description: String(data.get('description')).trim() || null,
            administrativeAreaId: data.get('administrativeAreaId') ? Number(data.get('administrativeAreaId')) : null,
            nights: Number(data.get('nights') || 0),
          });
        }}
      >
        <FormField label="Tên ngày / điểm đến">
          <input name="title" maxLength={200} defaultValue={editor.title} />
        </FormField>
        <DayPlaceFormFields areaId={editor.administrativeAreaId ?? null} nights={editor.nights ?? 0} />
        <FormField label="Ghi chú ngày">
          <textarea name="description" defaultValue={editor.description ?? ''} />
        </FormField>
      </WorkspaceForm>
    );
  if (editor?.kind === 'cancel' || editor?.kind === 'review' || editor?.kind === 'confirm') {
    // Mọi lần đổi trạng thái đều ghi lý do — bắt buộc khi huỷ, không bắt buộc khi xem xét/xác nhận.
    const kind = editor.kind;
    const texts = {
      cancel: ['Huỷ báo giá', 'Ghi lại lý do huỷ báo giá đã gửi.', 'Lý do huỷ'],
      review: [
        'Đối tác đang xem xét',
        'Đối tác đã nhận báo giá nhưng chưa chốt — ghi lý do đang chờ.',
        'Lý do đang xem xét',
      ],
      confirm: ['Xác nhận chốt báo giá', 'Ghi nhận đối tác đã đồng ý vối báo giá đã gửi.', 'Căn cứ xác nhận'],
    } as const;
    dialog = (
      <WorkspaceForm
        title={texts[kind][0]}
        description={texts[kind][1]}
        {...props}
        submit={(event) => {
          event.preventDefault();
          const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
          run(kind === 'cancel' ? { kind, reason } : { kind, reason: reason || undefined });
        }}
      >
        <FormField label={texts[kind][2]}>
          <textarea name="reason" required={kind === 'cancel'} maxLength={2000} />
        </FormField>
      </WorkspaceForm>
    );
  }
  if (editor?.kind === 'versions')
    dialog = <VersionReasonForm {...props} save={(reason) => run({ kind: 'versions', reason })} />;
  if (editor?.kind === 'send')
    dialog = (
      <ApiSendCheckDialog
        quotationId={id}
        currency={detail.currencyCode}
        pending={mutation.isPending}
        error={mutation.error}
        onClose={close}
        onSend={() => run({ kind: 'send' })}
        onJump={(issue) => {
          close();
          onJump?.(issue);
        }}
      />
    );
  if (editor?.kind === 'submitApproval')
    dialog = (
      <ApiSendCheckDialog
        mode="approval"
        quotationId={id}
        currency={detail.currencyCode}
        pending={mutation.isPending}
        error={mutation.error}
        onClose={close}
        onSend={() => run({ kind: 'submitApproval' })}
        onJump={(issue) => {
          close();
          onJump?.(issue);
        }}
      />
    );
  if (editor?.kind === 'approve' || editor?.kind === 'reject') {
    const reject = editor.kind === 'reject';
    dialog = (
      <WorkspaceForm
        title={reject ? 'Trả về báo giá' : 'Duyệt báo giá'}
        submitLabel={reject ? 'Trả về' : 'Duyệt'}
        description={
          reject
            ? 'Sale sẽ thấy lý do, sửa báo giá rồi gửi duyệt lại.'
            : 'Sau khi duyệt, Sale gửi báo giá cho khách. Sale sửa báo giá thì phải duyệt lại.'
        }
        {...props}
        submit={(event) => {
          event.preventDefault();
          const comment = String(new FormData(event.currentTarget).get('comment') ?? '').trim();
          run(reject ? { kind: 'reject', comment } : { kind: 'approve', comment: comment || undefined });
        }}
      >
        <FormField label={reject ? 'Lý do trả về' : 'Ghi chú (không bắt buộc)'}>
          <textarea name="comment" required={reject} maxLength={2000} />
        </FormField>
      </WorkspaceForm>
    );
  }
  if (editor?.kind === 'email') dialog = <ApiEmailDialog quotationId={id} onClose={close} />;
  if (editor && ['remove', 'apply', 'withdrawApproval'].includes(editor.kind)) {
    const messages = {
      withdrawApproval: [
        'Rút yêu cầu duyệt?',
        'Báo giá về lại bản nháp để bạn sửa tiếp. Muốn gửi khách thì phải gửi duyệt lại.',
      ],
      remove: ['Xoá dịch vụ?', 'Dòng dịch vụ sẽ bị xoá khỏi các phương án và tổng tiền được tính lại.'],
      apply: [
        `Chọn v${detail.versionNumber} làm bản đang áp dụng?`,
        `${detail.appliedVersionNumber ? `Chuyển bản đang áp dụng từ v${detail.appliedVersionNumber} sang v${detail.versionNumber}.` : `Áp dụng phiên bản v${detail.versionNumber}.`} Giữ nguyên nội dung, giá và lịch sử chốt của các phiên bản; không tạo bản sao. Chỉ thực hiện khi đã thống nhất với đối tác dùng bản chốt này.`,
      ],
    } as const;
    const key = editor.kind as keyof typeof messages;
    dialog = (
      <ConfirmDialog
        open
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={messages[key][0]}
        description={messages[key][1]}
        confirmLabel={
          key === 'apply'
            ? `Áp dụng v${detail.versionNumber}`
            : key === 'withdrawApproval'
              ? 'Rút yêu cầu'
              : 'Xác nhận'
        }
        pending={mutation.isPending}
        destructive={key === 'remove'}
        onConfirm={() => {
          if (editor.kind === 'remove') run({ kind: 'remove', itemId: editor.item.id });
          else if (editor.kind === 'apply') run({ kind: 'apply' });
          else if (editor.kind === 'withdrawApproval') run({ kind: 'withdrawApproval' });
        }}
      >
        {mutation.error && <p role="alert">{mutation.error.message}</p>}
      </ConfirmDialog>
    );
  }
  return {
    open: (next: Editor) => {
      mutation.reset();
      setEditor(next);
    },
    run,
    act: mutation.mutateAsync,
    dialog,
    pending: mutation.isPending,
    error: mutation.error,
    lastCommand: mutation.variables,
    savedAt: mutation.isSuccess ? new Date(mutation.submittedAt).toISOString() : undefined,
    saveState: mutation.isPending
      ? ('saving' as const)
      : mutation.isError
        ? ('error' as const)
        : mutation.isSuccess
          ? ('saved' as const)
          : ('idle' as const),
  };
}
