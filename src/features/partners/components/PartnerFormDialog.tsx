import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { HttpError } from '@/lib/http-client';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { usePartnerMutation, usePartners } from '../hooks/use-partners';
import type { Partner, PartnerInput } from '../services/partners.types';
import {
  PARTNER_COUNTRIES,
  suggestPartnerCode,
  validatePartnerCode,
  validatePartnerEmail,
  validatePartnerPhone,
} from '../utils/partner-validation';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

const NO_COUNTRY = '__none__';

export function PartnerFormDialog({ partner, close }: { partner?: Partner; close: () => void }) {
  const navigate = useNavigate();
  const save = usePartnerMutation(partner?.id);
  const [codeEdited, setCodeEdited] = useState(!!partner);
  const [touched, setTouched] = useState<Partial<Record<keyof PartnerInput, boolean>>>({});
  const [focusedField, setFocusedField] = useState<keyof PartnerInput | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState<PartnerInput>({
    code: partner?.code ?? '',
    name: partner?.name ?? '',
    country: partner?.country ?? '',
    contactName: partner?.contactName ?? '',
    email: partner?.email ?? '',
    phone: partner?.phone ?? '',
  });

  const trimmedCode = values.code.trim().toUpperCase();
  const debouncedCode = useDebouncedValue(trimmedCode, 250);
  const codeCheck = usePartners({ search: debouncedCode || undefined, page: 1, pageSize: 10 });
  const isLiveDuplicate =
    Boolean(debouncedCode) &&
    debouncedCode === trimmedCode &&
    (codeCheck.data?.data ?? []).some(
      (item) => item.code.toUpperCase() === trimmedCode && item.id !== partner?.id,
    );

  const serverDuplicateError =
    save.error instanceof HttpError &&
    (save.error.status === 409 || save.error.message.toLowerCase().includes('mã'))
      ? save.error.message
      : undefined;

  const codeError =
    validatePartnerCode(values.code) ??
    (isLiveDuplicate ? 'Mã đối tác đã tồn tại.' : serverDuplicateError);
  const nameError = values.name.trim() ? undefined : 'Nhập tên đối tác.';
  const emailError = validatePartnerEmail(values.email ?? '');
  const phoneError = validatePartnerPhone(values.phone ?? '', values.country);
  const hasErrors = Boolean(codeError || nameError || emailError || phoneError);

  const showError = (key: keyof PartnerInput, err?: string) => {
    if (!err) return undefined;
    if (focusedField === key && !(key === 'code' && serverDuplicateError)) return undefined;
    return touched[key] || submitted || (key === 'code' && (isLiveDuplicate || !!serverDuplicateError))
      ? err
      : undefined;
  };

  const selectedCountryMeta = PARTNER_COUNTRIES.find((c) => c.code === values.country);
  const legacyCountry =
    values.country && !selectedCountryMeta ? values.country : undefined;

  const markTouched = (key: keyof PartnerInput) =>
    setTouched((old) => (old[key] ? old : { ...old, [key]: true }));

  const field = (
    key: keyof PartnerInput,
    label: string,
    max: number,
    required = false,
    type = 'text',
    error?: string,
    hint?: string,
  ) => {
    const visibleError = showError(key, error);
    return (
      <label className={s.field}>
        <span>
          {label}
          {required ? ' *' : ''}
        </span>
        <Input
          aria-label={label}
          type={type}
          maxLength={max}
          aria-invalid={!!visibleError || undefined}
          value={values[key] ?? ''}
          onFocus={() => setFocusedField(key)}
          onBlur={() => {
            setFocusedField((cur) => (cur === key ? null : cur));
            markTouched(key);
          }}
          onChange={(e) => {
            const next = e.target.value;
            if (key === 'code') {
              setCodeEdited(next.trim().length > 0);
              if (save.error) save.reset();
            }
            setValues((old) => {
              const updated = { ...old, [key]: next };
              if (key === 'name' && !partner && !codeEdited) {
                updated.code = suggestPartnerCode(next, old.country);
              }
              return updated;
            });
          }}
        />
        {hint && <span className="text-caption text-ink-3">{hint}</span>}
        {visibleError && (
          <span role="alert" className="text-caption text-danger">
            {visibleError}
          </span>
        )}
      </label>
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
    >
      <DialogContent className={s.dialog} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{partner ? 'Sửa đối tác' : 'Thêm đối tác'}</DialogTitle>
          <DialogDescription>
            Mã giúp phân biệt các đại lý có cùng tên. Thông tin sẽ được dùng khi lập báo giá.
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (hasErrors) return;
            save.mutate(
              {
                kind: 'save',
                input: {
                  code: values.code.trim().toUpperCase(),
                  name: values.name.trim(),
                  country: values.country?.trim() || null,
                  contactName: values.contactName?.trim() || null,
                  phone: values.phone?.trim() || null,
                  email: values.email?.trim() || null,
                },
              },
              {
                onSuccess: (result) => {
                  if (!result) return;
                  toast.success(partner ? 'Đã cập nhật đối tác' : 'Đã tạo đối tác');
                  close();
                  if (!partner) void navigate(`/partners/${result.id}`);
                },
              },
            );
          }}
        >
          <fieldset disabled={save.isPending} className={`${s.fieldset} ${s.grid}`}>
            {field('name', 'Tên đối tác', 255, true, 'text', nameError)}
            {field('code', 'Mã đối tác', 50, true, 'text', codeError, 'Tự gợi ý theo tên; sửa được')}
            <div className={s.field}>
              <span>Quốc gia</span>
              <Select
                value={values.country || NO_COUNTRY}
                onValueChange={(v) => {
                  const nextCountry = v === NO_COUNTRY ? '' : v;
                  setValues((old) => ({
                    ...old,
                    country: nextCountry,
                    ...(!partner && !codeEdited && old.name.trim()
                      ? { code: suggestPartnerCode(old.name, nextCountry) }
                      : {}),
                  }));
                }}
              >
                <SelectTrigger aria-label="Quốc gia" className="w-full">
                  <SelectValue placeholder="Chọn quốc gia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_COUNTRY}>Chưa chọn</SelectItem>
                  {legacyCountry && <SelectItem value={legacyCountry}>{legacyCountry}</SelectItem>}
                  {PARTNER_COUNTRIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {field('contactName', 'Người liên hệ', 150)}
            {field('email', 'Email', 255, false, 'email', emailError)}
            {field('phone', 'Điện thoại', 30, false, 'text', phoneError, selectedCountryMeta?.phoneHint)}
          </fieldset>
          {!serverDuplicateError && <PartnerError error={save.error} />}
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={save.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={save.isPending || hasErrors}>
              {save.isPending ? 'Đang lưu…' : partner ? 'Lưu đối tác' : 'Ghi nhận đối tác'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
