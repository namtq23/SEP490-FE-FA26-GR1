import { SearchableSelect, type SelectOption } from '@/components/common/SearchableSelect';
import { COUNTRIES, countryByCode, countryLabel } from '@/lib/countries';

/** Khách đoàn chủ yếu từ Trung Quốc và vùng lân cận → ghim lên đầu danh sách. */
const PINNED = ['CN', 'TW', 'HK', 'MO', 'VN'];
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();
const ordered = [
  ...PINNED.map((code) => countryByCode(code)!),
  ...COUNTRIES.filter((c) => !PINNED.includes(c.code)),
];
const toOption = (c: (typeof COUNTRIES)[number]): SelectOption => ({
  value: c.code,
  label: `${c.name} (${c.code})`,
  hint: c.nameEn !== c.name ? c.nameEn : undefined,
});
async function search(text: string) {
  const q = fold(text.trim());
  return (q ? ordered.filter((c) => fold(`${c.code} ${c.name} ${c.nameEn}`).includes(q)) : ordered).map(
    toOption,
  );
}

/** Chọn quốc tịch theo mã ISO-2; giá trị cũ gõ tay (không phải mã) vẫn hiện để người dùng chọn lại. */
export function CountryPicker({
  id,
  value,
  onChange,
  onBlur,
  disabled,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <SearchableSelect
      id={id}
      value={value || null}
      onChange={(code) => {
        onChange(code ?? '');
        onBlur?.();
      }}
      queryKey={['static-countries']}
      fetchOptions={search}
      selectedLabel={countryByCode(value) ? countryLabel(value) : `${value} · chọn lại từ danh sách`}
      placeholder="Chọn quốc gia"
      searchPlaceholder="Gõ tên hoặc mã, vd Trung Quốc, China, CN"
      emptyText="Không có quốc gia khớp"
      clearable
      disabled={disabled}
      aria-invalid={invalid}
      aria-describedby={describedBy}
    />
  );
}
