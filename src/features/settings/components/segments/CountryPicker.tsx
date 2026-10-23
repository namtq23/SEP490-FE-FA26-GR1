import { X } from 'lucide-react';
import { useState } from 'react';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { countryService } from '@/features/admin/services/country.service';
import { normalizeCountries } from '../../utils/segment-utils';

interface CountryPickerProps {
  id: string;
  value: string[];
  onChange: (codes: string[]) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Chọn quốc gia của phân khúc từ danh sách chuẩn ISO (`/catalog/countries/reference`) —
 * cùng nguồn dữ liệu với Quản trị › Khu vực, không gõ tay mã nước nữa.
 */
export function CountryPicker({ id, value, onChange, onBlur, invalid, describedBy }: CountryPickerProps) {
  // Tên nước của các mã vừa chọn; mã có sẵn (sửa phân khúc cũ) chỉ hiện mã.
  const [names, setNames] = useState<Record<string, string>>({});

  const add = (code: string | null, label?: string) => {
    if (!code) return;
    if (label) setNames((m) => ({ ...m, [code]: label }));
    onChange(normalizeCountries([...value, code]));
    onBlur?.();
  };

  return (
    <div className="grid gap-2">
      <SearchableSelect
        id={id}
        value={null}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(code, option) => add(code, option?.label)}
        queryKey={['catalog', 'countries', 'reference', 'segment']}
        fetchOptions={async (search) =>
          (await countryService.reference(search)).map((c) => ({
            value: c.code,
            label: `${c.name} — ${c.code}`,
            hint: value.includes(c.code) ? 'Đã chọn cho phân khúc này' : c.nameEn,
            disabled: value.includes(c.code),
          }))
        }
        placeholder="Thêm quốc gia…"
        searchPlaceholder="Gõ tên hoặc mã, vd viet, VN"
      />
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((code) => (
            <li
              key={code}
              className="inline-flex items-center gap-1 rounded-sm bg-sheet-2 py-0.5 pl-1.5 text-table text-ink-2"
            >
              <span className="font-mono text-mono">{code}</span>
              {names[code] && <span className="text-ink-3">{names[code].split(' — ')[0]}</span>}
              <button
                type="button"
                className="rounded-sm p-0.5 text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => onChange(value.filter((c) => c !== code))}
                aria-label={`Bỏ ${code}`}
              >
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
