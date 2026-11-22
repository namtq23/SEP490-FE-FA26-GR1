import { useState } from 'react';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { versionCreationSchema } from '../../utils/version-creation';
import { FormField, WorkspaceForm } from './WorkspaceForm';

export function VersionReasonForm({
  detail,
  pending,
  error,
  close,
  save,
}: {
  detail: BackendQuotationDetail;
  pending: boolean;
  error: Error | null;
  close: () => void;
  save: (reason: string) => void;
}) {
  const [validation, setValidation] = useState<Error | null>(null);
  const supported = Object.hasOwn(detail, 'versionReason');
  return (
    <WorkspaceForm
      title={`Tạo phiên bản mới từ v${detail.versionNumber}`}
      description="Bản nguồn và bản đang áp dụng được giữ nguyên. Lý do được lưu cùng phiên bản mới và hiển thị trong lịch sử nội bộ."
      pending={pending}
      error={validation ?? error}
      close={close}
      submitDisabled={!supported}
      submitLabel="Tạo bản Nháp mới"
      submit={(event) => {
        event.preventDefault();
        const parsed = versionCreationSchema.safeParse({
          reason: new FormData(event.currentTarget).get('reason'),
        });
        if (!parsed.success) {
          setValidation(new Error(parsed.error.issues[0].message));
          return;
        }
        if (!supported) return;
        setValidation(null);
        save(parsed.data.reason);
      }}
    >
      <FormField label="Lý do tạo phiên bản (bắt buộc)" wide>
        <textarea
          name="reason"
          required
          maxLength={2000}
          rows={4}
          placeholder="Ví dụ: Khách yêu cầu đổi khách sạn và tăng số lượng phòng."
        />
      </FormField>
      <p className="col-span-full text-sm text-ink-3">
        Tối đa 2.000 ký tự. Nội dung này không xuất hiện trong bản in gửi khách.
      </p>
      {!supported && (
        <p role="status" className="col-span-full text-sm text-ink-3">
          API hiện chưa hỗ trợ lưu lý do tạo phiên bản. Form đang ở chế độ xem thử; cần cập nhật phần lưu
          trước khi tạo để không mất lý do.
        </p>
      )}
    </WorkspaceForm>
  );
}
