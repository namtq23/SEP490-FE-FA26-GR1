import type { BackendQuotationDetail, BackendQuotationOption } from '../../services/quotation-detail.api';
import type { QuotationCommand } from '../../services/quotation-workspace.api';
import { FormField, WorkspaceForm } from './WorkspaceForm';

export function ApiOptionForm({
  detail,
  option,
  pending,
  error,
  close,
  save,
}: {
  detail: BackendQuotationDetail;
  option?: BackendQuotationOption;
  pending: boolean;
  error?: Error | null;
  close: () => void;
  save: (command: QuotationCommand) => void;
}) {
  return (
    <WorkspaceForm
      title={option ? `Dịch vụ phương án ${option.code}` : 'Thêm phương án'}
      description="Mỗi dịch vụ đang áp dụng phải thuộc ít nhất một phương án. Dịch vụ dùng chung có thể nằm trong nhiều phương án."
      pending={pending}
      error={error}
      close={close}
      submit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const itemIds = data.getAll('itemIds').map(Number);
        save(
          option
            ? { kind: 'optionItems', optionId: option.id, itemIds }
            : {
                kind: 'option',
                code: String(data.get('code')).trim(),
                name: String(data.get('name')).trim(),
                itemIds,
              },
        );
      }}
    >
      {!option && (
        <>
          <FormField label="Mã phương án">
            <input
              name="code"
              maxLength={1}
              pattern="[ABC]"
              title="Chọn mã A, B hoặc C chưa sử dụng"
              defaultValue={['A', 'B', 'C'].find((code) => !detail.options.some((o) => o.code === code))}
              required
            />
          </FormField>
          <FormField label="Tên phương án">
            <input name="name" maxLength={150} required />
          </FormField>
        </>
      )}
      {detail.items.map((item) => (
        <FormField key={item.id} label={item.name}>
          <input
            name="itemIds"
            type="checkbox"
            value={item.id}
            defaultChecked={option ? option.itemIds.includes(item.id) : true}
          />
        </FormField>
      ))}
    </WorkspaceForm>
  );
}
