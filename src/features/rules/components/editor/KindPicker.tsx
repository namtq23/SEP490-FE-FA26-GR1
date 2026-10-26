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

/**
 * Áp lên loại dịch vụ (chọn nhiều, ít nhất một). Loại ngoài `RULE_SERVICE_TYPES` bị khoá — vẫn cho bỏ chọn
 * nếu quy tắc cũ đang có, để sửa được về Khách sạn.
 */
export function ServiceTypePicker({
  id,
  value,
  onChange,
  disabled,
  invalid,
}: {
  id: string;
  value: ServiceType[];
  onChange: (types: ServiceType[]) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <ToggleGroup
      id={id}
      type="multiple"
      variant="outline"
      value={value}
      onValueChange={(v) => onChange(SERVICE_TYPE_ORDER.filter((t) => v.includes(t)))}
      className="flex-wrap"
      spacing={1}
      disabled={disabled}
      aria-label="Áp lên loại dịch vụ"
      aria-invalid={invalid}
    >
      {SERVICE_TYPE_ORDER.map((t) => {
        const supported = RULE_SERVICE_TYPES.includes(t);
        return (
          <ToggleGroupItem
            key={t}
            value={t}
            disabled={!supported && !value.includes(t)}
            title={supported ? undefined : 'Chưa hỗ trợ — nghiệp vụ quy tắc cho loại dịch vụ này chưa chốt'}
            className={`h-7 text-table ${ON}`}
          >
            {SERVICE_TYPE_LABELS[t]}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
