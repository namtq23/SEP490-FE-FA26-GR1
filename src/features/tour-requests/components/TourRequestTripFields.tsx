import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useSegments, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { onDatePaste } from '@/lib/date-paste';
import type { ConfidenceField } from '../services/tour-request-ai.types';
import type { FieldHint } from '../utils/tour-request-ai';
import type { TourRequestFormValues } from '../utils/tour-request-form';
import { HintedField } from './HintedField';
import s from './TourRequestUi.module.css';

type Hints = Partial<Record<ConfidenceField, FieldHint>>;

/**
 * Thông tin chuyến dùng cho trợ lý gợi ý (UC-AI-01): tỉnh/thành, ngày về, HDV, hạng KS, thị trường, ngân sách.
 * Đều tuỳ chọn — yêu cầu nhập tay cũ vẫn lưu được khi để trống.
 */
export function TourRequestTripFields({
  values,
  set,
  hints = {},
  areaNames = {},
}: {
  values: TourRequestFormValues;
  set: (patch: Partial<TourRequestFormValues>) => void;
  hints?: Hints;
  /** Tên tỉnh đã biết (từ yêu cầu / bản nháp) để hiện chip trước khi danh mục tải xong. */
  areaNames?: Record<number, string>;
}) {
  const areas = useAreas();
  const segments = useSegments();
  const tiers = useStarTiers();
  const provinces = (areas.data ?? []).filter((a) => /vi[eệ]t\s*nam/i.test(a.countryName));
  const nameOf = (id: number) =>
    provinces.find((a) => Number(a.id) === id)?.name ?? areaNames[id] ?? `#${id}`;
  const left = provinces.filter((a) => !values.areaIds.includes(Number(a.id)));
  return (
    <>
      <HintedField label="Tỉnh/thành của chuyến" hint={hints.destinations} as="div">
        <div className={s.chips}>
          {values.areaIds.map((id) => (
            <span key={id} className={s.chip}>
              {nameOf(id)}
              <button
                type="button"
                aria-label={`Bỏ ${nameOf(id)}`}
                onClick={() => set({ areaIds: values.areaIds.filter((x) => x !== id) })}
              >
                <X aria-hidden size={14} />
              </button>
            </span>
          ))}
          <select
            aria-label="Thêm tỉnh/thành"
            className={s.select}
            value=""
            disabled={areas.isPending}
            onChange={(e) => e.target.value && set({ areaIds: [...values.areaIds, Number(e.target.value)] })}
          >
            <option value="">{areas.isPending ? 'Đang tải…' : '+ Thêm tỉnh/thành'}</option>
            {left.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </HintedField>
      <div className={s.grid}>
        <HintedField label="Ngày về dự kiến" hint={hints.dates}>
          <Input
            aria-label="Ngày về dự kiến"
            type="date"
            min={values.startDate || undefined}
            value={values.endDate}
            onChange={(e) => set({ endDate: e.target.value })}
            onPaste={onDatePaste((endDate) => set({ endDate }))}
          />
        </HintedField>
        <HintedField label="Hướng dẫn viên đi theo đoàn" hint={hints.guests}>
          <Input
            aria-label="Hướng dẫn viên đi theo đoàn"
            type="number"
            min={0}
            max={1000}
            value={values.guideCount}
            onChange={(e) => set({ guideCount: e.target.value })}
          />
        </HintedField>
        <HintedField label="Hạng khách sạn" hint={hints.hotelStars}>
          <select
            aria-label="Hạng khách sạn"
            className={s.select}
            value={values.starTierId}
            onChange={(e) => set({ starTierId: e.target.value })}
          >
            <option value="">— Chưa rõ —</option>
            {(tiers.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </HintedField>
        <HintedField label="Thị trường khách" hint={hints.market}>
          <select
            aria-label="Thị trường khách"
            className={s.select}
            value={values.marketSegmentId}
            onChange={(e) => set({ marketSegmentId: e.target.value })}
          >
            <option value="">— Chưa rõ —</option>
            {(segments.data ?? [])
              .filter((g) => !g.disabled || g.id === values.marketSegmentId)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
          </select>
        </HintedField>
        <HintedField label="Ngân sách / khách" hint={hints.budget}>
          <div className={s.inline}>
            <Input
              aria-label="Ngân sách / khách"
              inputMode="decimal"
              value={values.budgetPerPerson}
              onChange={(e) => set({ budgetPerPerson: e.target.value })}
              placeholder="vd 180"
            />
            <Input
              aria-label="Tiền tệ ngân sách"
              className={s.currency}
              maxLength={3}
              value={values.budgetCurrency}
              onChange={(e) => set({ budgetCurrency: e.target.value.toUpperCase() })}
            />
          </div>
        </HintedField>
      </div>
    </>
  );
}
