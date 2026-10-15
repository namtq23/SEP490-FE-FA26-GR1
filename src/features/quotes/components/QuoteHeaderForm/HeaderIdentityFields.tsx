import { Controller } from 'react-hook-form';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import { countryName } from '@/lib/places';
import { pickable } from '@/features/settings/utils/pickable';
import { PartnerCombobox } from './PartnerCombobox';
import type { HeaderFormApi } from './use-header-form';

const NONE = 'none';

interface HeaderIdentityFieldsProps {
  h: HeaderFormApi;
  segments: MarketSegment[];
  partners: string[];
}

/** Đối tác (nhập tự do + gợi ý) · quốc gia (theo phân khúc) · phân khúc (đặt markup mặc định). */
export function HeaderIdentityFields({ h, segments, partners }: HeaderIdentityFieldsProps) {
  const { form } = h;
  const errors = form.formState.errors;
  const segment = segments.find((s) => s.id === form.watch('segmentId'));
  const countries = [
    ...new Set([...(segment?.countries ?? []), form.watch('partnerCountry')].filter(Boolean)),
  ];

  return (
    <>
      <FormField
        id="q-partner"
        label="Đối tác"
        required
        error={errors.partnerName?.message}
        className="sm:col-span-2"
      >
        <Controller
          control={form.control}
          name="partnerName"
          render={({ field }) => (
            <PartnerCombobox
              {...fieldA11y('q-partner', errors.partnerName?.message)}
              ref={field.ref}
              value={field.value}
              suggestions={partners}
              placeholder="Vd: Formosa Travel"
              onBlur={field.onBlur}
              onChange={(v) => {
                field.onChange(v);
                h.live('partnerName', v);
              }}
            />
          )}
        />
      </FormField>
      <FormField id="q-country" label="Quốc gia đối tác">
        <Controller
          control={form.control}
          name="partnerCountry"
          render={({ field }) => (
            <Select
              value={field.value || NONE}
              onValueChange={(v) => {
                field.onChange(v === NONE ? '' : v);
                h.live('partnerCountry', v === NONE ? '' : v);
              }}
            >
              <SelectTrigger id="q-country" ref={field.ref} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Chưa chọn</SelectItem>
                {countries.map((c) => (
                  <SelectItem key={c} value={c}>
                    {countryName(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      <FormField
        id="q-segment"
        label="Phân khúc"
        required
        error={errors.segmentId?.message}
        hint={segment && `markup gợi ý ${segment.markupMinPct}–${segment.markupMaxPct}%`}
      >
        <Controller
          control={form.control}
          name="segmentId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={h.requestSegment}>
              <SelectTrigger
                ref={field.ref}
                className="w-full"
                {...fieldA11y('q-segment', errors.segmentId?.message, segment)}
              >
                <SelectValue placeholder="Chọn phân khúc" />
              </SelectTrigger>
              <SelectContent>
                {pickable(segments, field.value).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
    </>
  );
}
