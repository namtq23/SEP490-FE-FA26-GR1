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
import { ApiItemForm } from './ApiItemForm';
import { ApiOptionForm } from './ApiOptionForm';
import { FormField, WorkspaceForm } from './WorkspaceForm';

type Editor =
  | { kind: 'header' | 'option' | 'cancel' | 'review' | 'confirm' }
  | { kind: 'add'; dayNumber?: number; serviceCategory?: string }
  | { kind: 'day'; dayNumber: number; title: string; description: string | null }
  | { kind: 'item' | 'remove'; item: BackendQuotationItem }
  | { kind: 'optionItems'; option: BackendQuotationOption }
  | { kind: 'send' | 'versions' | 'apply' };

export function useApiWorkspaceControls(id: string, detail: BackendQuotationDetail) {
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
          });
        }}
      >
        <FormField label="Tên ngày / điểm đến">
          <input name="title" maxLength={200} defaultValue={editor.title} />
        </FormField>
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
  if (editor && ['remove', 'send', 'versions', 'apply'].includes(editor.kind)) {
    const messages = {
      remove: ['Xoá dịch vụ?', 'Dòng dịch vụ sẽ bị xoá khỏi các phương án và tổng tiền được tính lại.'],
      send: [
        'Đánh dấu đã gửi báo giá?',
        'Hệ thống lưu bản gửi khách và khoá chỉnh sửa phiên bản này. Thao tác này không tự gửi email cho đối tác.',
      ],
      apply: [
        `Chọn v${detail.versionNumber} làm bản đang áp dụng?`,
        `${detail.appliedVersionNumber ? `Chuyển bản đang áp dụng từ v${detail.appliedVersionNumber} sang v${detail.versionNumber}.` : `Áp dụng phiên bản v${detail.versionNumber}.`} Giữ nguyên nội dung, giá và lịch sử chốt của các phiên bản; không tạo bản sao. Chỉ thực hiện khi đã thống nhất với đối tác dùng bản chốt này.`,
      ],
      versions: [
        `Tạo bản Nháp mới từ nội dung v${detail.versionNumber}?`,
        `Sao chép đúng nội dung v${detail.versionNumber} đang xem, dùng số phiên bản tiếp theo của báo giá. Bản nguồn và bản đang áp dụng được giữ nguyên. Giá sao chép cần được kiểm tra lại trước khi gửi/chốt.`,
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
          key === 'versions'
            ? 'Tạo bản Nháp mới'
            : key === 'apply'
              ? `Áp dụng v${detail.versionNumber}`
              : 'Xác nhận'
        }
        pending={mutation.isPending}
        destructive={key === 'remove'}
        onConfirm={() => {
          if (editor.kind === 'remove') run({ kind: 'remove', itemId: editor.item.id });
          else if (editor.kind === 'send' || editor.kind === 'versions' || editor.kind === 'apply')
            run({ kind: editor.kind });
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
