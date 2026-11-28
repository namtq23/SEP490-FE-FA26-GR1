import { MoneyText } from '@/components/common/MoneyText';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { PrintLanguage } from '../../services/quotation.types';
import { EXPORT_DETAIL_LABELS, type ExportDetail, type ExportOptions } from '../../utils/export-options';
import { PRINT_LANGUAGES } from '../../utils/print-labels';
import type { OptionTotals } from '../../utils/pricing.types';
import { optionTitle } from '../../utils/tour-options';

interface ExportFieldsProps {
  value: ExportOptions;
  onChange: (patch: Partial<ExportOptions>) => void;
  /** Phương án đủ KS mọi đêm (đưa được cho khách). */
  options: ExportOptionChoice[];
  idPrefix: string;
  /** Có lý do thì khoá công tắc bảng bậc và hiện lý do (vd báo giá đã gửi). */
  tiersDisabledReason?: string;
}

/** Phương án chọn được trong Trình xuất (báo giá mock hay báo giá thật đều cung cấp được). */
export type ExportOptionChoice = Pick<OptionTotals, 'code' | 'name' | 'pricePerPaxUsd'>;

const LEGEND = 'mb-1.5 text-label tracking-[0.06em] text-ink-3 uppercase';

/** Tuỳ chọn bản gửi khách: ngôn ngữ · phương án (1–3) · mức chi tiết · bảng bậc pax. */
export function ExportFields({ value, onChange, options, idPrefix, tiersDisabledReason }: ExportFieldsProps) {
  const names = new Map(options.filter((o) => o.name).map((o) => [o.code, o.name as string]));
  const toggle = (code: ExportOptionChoice['code'], on: boolean) => {
    const next = on ? [...value.options, code] : value.options.filter((c) => c !== code);
    if (next.length) onChange({ options: options.map((o) => o.code).filter((c) => next.includes(c)) });
  };

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className={LEGEND}>Ngôn ngữ</legend>
        <ToggleGroup
          type="single"
          value={value.lang}
          onValueChange={(v) => v && onChange({ lang: v as PrintLanguage })}
          aria-label="Ngôn ngữ"
          className="rounded-xl border border-rule-strong bg-sheet shadow-card"
        >
          {PRINT_LANGUAGES.map((l) => (
            <ToggleGroupItem
              key={l.value}
              value={l.value}
              size="sm"
              className="px-3 text-table data-[state=on]:bg-primary data-[state=on]:text-on-primary"
            >
              {l.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </fieldset>
      <fieldset>
        <legend className={LEGEND}>Phương án đưa vào</legend>
        {options.length === 0 ? (
          <p className="text-caption text-ink-3">Chưa có phương án đủ khách sạn mọi đêm.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {options.map((o) => {
              const checked = value.options.includes(o.code);
              const id = `${idPrefix}-opt-${o.code}`;
              return (
                <li key={o.code} className="flex items-center gap-2">
                  <Checkbox
                    id={id}
                    checked={checked}
                    disabled={checked && value.options.length === 1}
                    onCheckedChange={(v) => toggle(o.code, v === true)}
                  />
                  <Label htmlFor={id} className="min-w-0 flex-1 truncate text-table font-normal">
                    {optionTitle(o.code, names)}
                  </Label>
                  <MoneyText value={o.pricePerPaxUsd} currency="USD" unit="/pax" className="text-caption" />
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
      <fieldset>
        <legend className={LEGEND}>Mức chi tiết</legend>
        <RadioGroup value={value.detail} onValueChange={(v) => onChange({ detail: v as ExportDetail })}>
          {(Object.keys(EXPORT_DETAIL_LABELS) as ExportDetail[]).map((d) => (
            <div key={d} className="flex items-center gap-2">
              <RadioGroupItem value={d} id={`${idPrefix}-detail-${d}`} />
              <Label htmlFor={`${idPrefix}-detail-${d}`} className="text-table font-normal">
                {EXPORT_DETAIL_LABELS[d]}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
      <div className="flex items-center gap-2">
        <Switch
          id={`${idPrefix}-tiers`}
          checked={value.tiers && !tiersDisabledReason}
          disabled={!!tiersDisabledReason}
          onCheckedChange={(v) => onChange({ tiers: v })}
        />
        <Label htmlFor={`${idPrefix}-tiers`} className="text-table font-normal">
          Kèm bảng giá theo bậc số khách
        </Label>
      </div>
      {tiersDisabledReason && <p className="-mt-2 text-caption text-ink-3">{tiersDisabledReason}</p>}
      <div className="flex items-center gap-2">
        <Switch
          id={`${idPrefix}-children`}
          checked={value.children}
          onCheckedChange={(v) => onChange({ children: v })}
        />
        <Label htmlFor={`${idPrefix}-children`} className="text-table font-normal">
          Kèm bảng giá trẻ em
        </Label>
      </div>
    </div>
  );
}
