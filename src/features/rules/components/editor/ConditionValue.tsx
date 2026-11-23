import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CONDITION_UNITS } from '../../services/rule.types';
import { usePricingEvents } from '../../hooks/use-pricing-events';
import { WEEKDAY_OPTIONS } from '../../utils/rule-format';
import type { ConditionRowValues } from './rule-form';

const ON = 'data-[state=on]:bg-primary data-[state=on]:text-on-primary';
const DAY_LABEL: Record<string, string> = {
  '0': 'CN',
  '1': 'T2',
  '2': 'T3',
  '3': 'T4',
  '4': 'T5',
  '5': 'T6',
  '6': 'T7',
};
const DAY_NAME: Record<string, string> = {
  '0': 'Chủ nhật',
  '1': 'Thứ 2',
  '2': 'Thứ 3',
  '3': 'Thứ 4',
  '4': 'Thứ 5',
  '5': 'Thứ 6',
  '6': 'Thứ 7',
};

interface ConditionValueProps {
  id: string;
  row: ConditionRowValues;
  onChange: (patch: Partial<ConditionRowValues>) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}

/** Ô giá trị của một dòng điều kiện: chip thứ (đêm của ngày đó), chip sự kiện, hoặc số / khoảng số. */
export function ConditionValue({ id, row, onChange, invalid, describedBy, disabled }: ConditionValueProps) {
  const events = usePricingEvents();
  if (row.attribute === 'weekday' || row.attribute === 'event') {
    const options =
      row.attribute === 'weekday'
        ? WEEKDAY_OPTIONS.map((d) => ({
            value: d,
            label: DAY_LABEL[d],
            name: `Đêm ${DAY_NAME[d].toLowerCase()}`,
          }))
        : events.map((e) => ({ value: e.id, label: e.name, name: e.name }));
    return (
      <ToggleGroup
        id={id}
        type="multiple"
        variant="outline"
        spacing={1}
        value={row.values}
        onValueChange={(values) =>
          onChange({ values: options.map((o) => o.value).filter((v) => values.includes(v)) })
        }
        className="flex-wrap"
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        aria-label={row.attribute === 'weekday' ? 'Đêm trong tuần' : 'Sự kiện'}
      >
        {options.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            aria-label={o.name}
            className={`h-7 text-table ${ON}`}
          >
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    );
  }
  const unit = CONDITION_UNITS[row.attribute];
  const a11y = { 'aria-invalid': invalid, 'aria-describedby': describedBy };
  return (
    <div className="flex items-center gap-1.5">
      <Input
        id={id}
        inputMode="numeric"
        value={row.value}
        onChange={(e) => onChange({ value: e.target.value })}
        className="w-20"
        disabled={disabled}
        aria-label={row.operator === 'between' ? 'Từ' : 'Giá trị'}
        {...a11y}
      />
      {row.operator === 'between' && (
        <>
          <span className="text-ink-3">–</span>
          <Input
            inputMode="numeric"
            value={row.max}
            onChange={(e) => onChange({ max: e.target.value })}
            className="w-20"
            disabled={disabled}
            aria-label="Đến"
            {...a11y}
          />
        </>
      )}
      {unit && <span className="text-table text-ink-3">{unit}</span>}
    </div>
  );
}
