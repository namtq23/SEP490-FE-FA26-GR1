import { CircleAlert } from 'lucide-react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { pickable } from '@/features/settings/utils/pickable';
import type { RuleLookup } from '../../hooks/use-rule-lookup';
import type { ScopeAttribute } from '../../services/rule.types';
import type { RuleFormValues } from './rule-form';
import { ScopeGroup, type ScopeOption } from './ScopeGroup';

interface ScopeFieldsProps {
  form: UseFormReturn<RuleFormValues>;
  lookup: RuleLookup;
  disabled?: boolean;
  /** Nhóm phạm vi hiện ra; mặc định đủ 4 (ngoại lệ nhà cung cấp chỉ cần Phân khúc). */
  attributes?: readonly ScopeAttribute[];
}

/** Phạm vi áp dụng dạng chip: hạng sao · phân khúc · mùa · khu vực (bỏ trống = Tất cả). */
export function ScopeFields({ form, lookup, disabled, attributes }: ScopeFieldsProps) {
  const scope = useWatch({ control: form.control, name: 'scope' });
  const serviceTypes = useWatch({ control: form.control, name: 'serviceTypes' });
  const errors = form.formState.errors.scope;
  // Quy tắc xe chỉ chọn một trong ba vùng miền (danh mục BE, không có "Tất cả").
  const vehicle = serviceTypes.includes('vehicle');
  const regionOptions: ScopeOption[] = vehicle
    ? lookup.vehicleRegions.map((r) => ({ id: r.id, name: r.name }))
    : lookup.regions.map((r) => ({ id: r.id, name: r.name }));
  const all: { attr: ScopeAttribute; label: string; options: ScopeOption[] }[] = [
    { attr: 'star_tier', label: 'Hạng sao', options: lookup.starTiers },
    { attr: 'segment', label: 'Phân khúc', options: pickable(lookup.segments, scope?.segment) },
    { attr: 'season', label: 'Mùa', options: pickable(lookup.seasons, scope?.season) },
    { attr: 'region', label: vehicle ? 'Vùng miền' : 'Khu vực', options: regionOptions },
  ];
  const groups = all.filter(
    (g) =>
      (!attributes || attributes.includes(g.attr)) &&
      (g.attr !== 'star_tier' || serviceTypes.includes('hotel')),
  );
  const messages = groups.map((g) => errors?.[g.attr]?.message).filter(Boolean);

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Phạm vi áp dụng">
        {groups.map((g) => (
          <ScopeGroup
            key={g.attr}
            label={g.label}
            options={g.options.map((o) => ({ id: o.id, name: o.name }))}
            value={scope?.[g.attr] ?? null}
            single={vehicle && g.attr === 'region'}
            allowAll={!(vehicle && g.attr === 'region')}
            invalid={!!errors?.[g.attr]}
            disabled={disabled}
            onChange={(v) =>
              form.setValue(`scope.${g.attr}`, v, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
          />
        ))}
      </div>
      {messages.map((m) => (
        <p key={m} className="inline-flex items-center gap-1 text-caption text-danger">
          <CircleAlert aria-hidden className="size-3.5" /> {m}
        </p>
      ))}
    </div>
  );
}
