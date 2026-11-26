import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SERVICE_TYPE_LABELS, SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import { RULE_KIND_LABELS, RULE_SERVICE_TYPES, type SharedRuleKind } from '../../services/rule.types';

const ON = 'data-[state=on]:bg-primary data-[state=on]:text-on-primary data-[state=on]:hover:bg-primary-ink';

/** Loại quy tắc dạng nút chọn (Phụ thu · Giảm giá · FOC · Markup · Min-stay [· Sàn lãi gộp]). */
export function KindPicker({
  id,
  kinds,
  value,
  onChange,
  disabled,
}: {
  id: string;
  kinds: readonly SharedRuleKind[];
  value: SharedRuleKind;
  onChange: (kind: SharedRuleKind) => void;
  disabled?: boolean;
}) {
  return (
    <ToggleGroup
      id={id}
      type="single"
      variant="outline"
      value={value}
      onValueChange={(v) => v && onChange(v as SharedRuleKind)}
      className="w-full flex-wrap rounded-md bg-sheet-2 p-1"
      spacing={1}
      disabled={disabled}
      aria-label="Loại quy tắc"
    >
      {kinds.map((k) => (
        <ToggleGroupItem key={k} value={k} className={`h-8 flex-1 border-0 text-table ${ON}`}>
          {RULE_KIND_LABELS[k]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Mỗi quy tắc chọn một dịch vụ; bản ghi cũ nhiều dịch vụ phải được chọn lại trước khi lưu. */
export function ServiceTypePicker({
  id,
  value,
  onChange,
  disabled,
  invalid,
  allowed = RULE_SERVICE_TYPES,
}: {
  id: string;
  value: ServiceType[];
  onChange: (types: ServiceType[]) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** Dịch vụ người dùng được tạo quy tắc (Quản lý: theo bộ phận). */
  allowed?: readonly ServiceType[];
}) {
  if (disabled && value.length > 1)
    return <p className="text-table">{value.map((type) => SERVICE_TYPE_LABELS[type]).join(' · ')}</p>;
  return (
    <ToggleGroup
      id={id}
      type="single"
      variant="outline"
      value={value.length === 1 ? value[0] : ''}
      onValueChange={(v) => v && onChange([v as ServiceType])}
      className="flex-wrap"
      spacing={1}
      disabled={disabled}
      aria-label="Loại dịch vụ"
      aria-invalid={invalid}
    >
      {SERVICE_TYPE_ORDER.filter((t) => RULE_SERVICE_TYPES.includes(t)).map((t) => {
        const inScope = allowed.includes(t);
        return (
          <ToggleGroupItem
            key={t}
            value={t}
            disabled={!inScope}
            title={inScope ? undefined : 'Ngoài bộ phận của bạn — chỉ Tổng quản tạo quy tắc cho mọi bộ phận'}
            className={`h-7 text-table ${ON}`}
          >
            {SERVICE_TYPE_LABELS[t]}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
