import { useEffect, useState } from 'react';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/query';
import { useCreateCountry, useRenameCountry } from '../../hooks/use-countries';
import { countryService } from '../../services/country.service';
import type { Country } from '../../services/country.types';

interface CountrySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Có = đổi tên khu vực; không = thêm khu vực từ danh sách quốc gia chuẩn. */
  country?: Country;
}

/** Thêm khu vực: gõ để tìm trong danh sách quốc gia chuẩn ISO (nước đã có hiện mờ). Sửa: chỉ đổi tên hiển thị. */
export function CountrySheet({ open, onOpenChange, country }: CountrySheetProps) {
  const create = useCreateCountry();
  const rename = useRenameCountry();
  const [code, setCode] = useState<string | null>(null);
  const [label, setLabel] = useState<string>();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setCode(null);
    setLabel(undefined);
    setName(country?.name ?? '');
    setError(undefined);
  }, [open, country]);

  const close = () => onOpenChange(false);
  const submit = () => {
    if (country) {
      if (!name.trim()) return setError('Nhập tên khu vực');
      return rename.mutate({ id: country.id, name: name.trim() }, { onSuccess: close });
    }
    if (!code) return setError('Chọn quốc gia');
    create.mutate(code, { onSuccess: close, onError: (e) => setError(errorMessage(e)) });
  };

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={country ? `Đổi tên ${country.code}` : 'Thêm khu vực'}
      description={
        country
          ? 'Tên hiển thị khi chọn khu vực cho nhà cung cấp.'
          : 'Chọn từ danh sách quốc gia chuẩn ISO 3166-1; mã quốc gia (vd VN) được lưu vào hệ thống.'
      }
      dirty={country ? name !== country.name : !!code}
      submitting={create.isPending || rename.isPending}
      onSubmit={submit}
    >
      {country ? (
        <FormField id="country-name" label="Tên khu vực" required error={error}>
          <Input
            {...fieldA11y('country-name', error)}
            value={name}
            maxLength={100}
            onChange={(e) => {
              setName(e.target.value);
              setError(undefined);
            }}
          />
        </FormField>
      ) : (
        <FormField
          id="country-code"
          label="Quốc gia"
          required
          error={error}
          hint="Gõ tên hoặc mã, vd viet, VN"
        >
          <SearchableSelect
            {...fieldA11y('country-code', error, true)}
            value={code}
            selectedLabel={label}
            onChange={(value, option) => {
              setCode(value);
              setLabel(option?.label);
              setError(undefined);
            }}
            queryKey={['catalog', 'countries', 'reference']}
            fetchOptions={async (search) =>
              (await countryService.reference(search)).map((c) => ({
                value: c.code,
                label: `${c.name} — ${c.code}`,
                hint: c.added ? 'Đã có trong danh mục' : c.nameEn,
                disabled: c.added,
              }))
            }
            placeholder="Chọn quốc gia"
            searchPlaceholder="Gõ để tìm quốc gia…"
          />
        </FormField>
      )}
    </EditSheet>
  );
}
