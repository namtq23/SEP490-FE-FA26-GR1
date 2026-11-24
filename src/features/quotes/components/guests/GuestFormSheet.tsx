import { UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditSheet } from '@/components/common/EditSheet';
import { FormField } from '@/components/common/Form';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAddGuests, useUpdateGuest } from '../../hooks/use-quotation-guests';
import {
  GENDER_LABEL,
  SPECIAL_REQUEST_LABEL,
  SPECIAL_REQUESTS,
  type Gender,
  type Guest,
  type GuestInput,
  type VisaTypeOption,
} from '../../services/quotation-guests.api';

const empty: GuestInput = {
  fullName: '',
  gender: null,
  dateOfBirth: null,
  nationalityCountryId: null,
  passportNumber: null,
  passportIssuedOn: null,
  passportExpiresOn: null,
  visaTypeId: null,
  specialRequests: [],
  specialNote: null,
};

const toInput = (g: Guest): GuestInput => ({
  fullName: g.fullName,
  gender: g.gender,
  dateOfBirth: g.dateOfBirth,
  nationalityCountryId: g.nationalityCountryId,
  passportNumber: g.passportNumber,
  passportIssuedOn: g.passportIssuedOn,
  passportExpiresOn: g.passportExpiresOn,
  visaTypeId: g.visaTypeId,
  specialRequests: g.specialRequests,
  specialNote: g.specialNote,
});

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 text-body text-ink outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Sheet thêm/sửa một khách (UC-D02). Loại visa do khách chọn; đổi loại visa thì nhân viên visa chọn lại dịch vụ. */
export function GuestFormSheet({
  open,
  onOpenChange,
  quoteId,
  guest,
  countries,
  visaTypes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quoteId: string;
  guest?: Guest;
  countries: { id: number; name: string }[];
  visaTypes: VisaTypeOption[];
}) {
  const [v, setV] = useState<GuestInput>(empty);
  const [touched, setTouched] = useState(false);
  const add = useAddGuests(quoteId);
  const update = useUpdateGuest(quoteId);

  useEffect(() => {
    if (open) {
      setV(guest ? toInput(guest) : empty);
      setTouched(false);
    }
  }, [open, guest]);

  const set = <K extends keyof GuestInput>(k: K, value: GuestInput[K]) => setV((p) => ({ ...p, [k]: value }));
  const nameError = touched && !v.fullName.trim() ? 'Nhập họ tên như trên hộ chiếu' : undefined;
  const dateError =
    v.passportIssuedOn && v.passportExpiresOn && v.passportExpiresOn <= v.passportIssuedOn
      ? 'Ngày hết hạn phải sau ngày cấp'
      : undefined;
  const visaChanged = !!guest?.visaServiceId && guest.visaTypeId !== v.visaTypeId;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!v.fullName.trim() || dateError) return;
    const input = { ...v, fullName: v.fullName.trim(), passportNumber: v.passportNumber?.trim().toUpperCase() || null };
    const done = { onSuccess: () => onOpenChange(false) };
    if (guest) update.mutate({ guestId: guest.id, guest: input }, done);
    else add.mutate([input], done);
  };

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={guest ? `Sửa khách ${guest.fullName}` : 'Thêm khách'}
      description="Thông tin hộ chiếu cơ bản chỉ Sale phụ trách và nhân viên visa xem được đầy đủ."
      icon={UserRound}
      onSubmit={submit}
      submitting={add.isPending || update.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField labelStyle="caps" id="g-name" label="Họ tên (như hộ chiếu)" required error={nameError} className="sm:col-span-2">
          <Input id="g-name" value={v.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="NGUYEN VAN A" />
        </FormField>
        <FormField labelStyle="caps" id="g-nat" label="Quốc tịch">
          <select
            id="g-nat"
            className={selectClass}
            value={v.nationalityCountryId ?? ''}
            onChange={(e) => set('nationalityCountryId', e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">—</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField labelStyle="caps" id="g-gender" label="Giới tính">
          <select
            id="g-gender"
            className={selectClass}
            value={v.gender ?? ''}
            onChange={(e) => set('gender', (e.target.value || null) as Gender | null)}
          >
            <option value="">—</option>
            {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => (
              <option key={g} value={g}>
                {GENDER_LABEL[g]}
              </option>
            ))}
          </select>
        </FormField>
        <FormField labelStyle="caps" id="g-dob" label="Ngày sinh">
          <Input id="g-dob" type="date" value={v.dateOfBirth ?? ''} onChange={(e) => set('dateOfBirth', e.target.value || null)} />
        </FormField>
        <FormField labelStyle="caps" id="g-pp" label="Số hộ chiếu">
          <Input
            id="g-pp"
            className="font-mono uppercase"
            value={v.passportNumber ?? ''}
            onChange={(e) => set('passportNumber', e.target.value || null)}
          />
        </FormField>
        <FormField labelStyle="caps" id="g-issued" label="Ngày cấp">
          <Input
            id="g-issued"
            type="date"
            value={v.passportIssuedOn ?? ''}
            onChange={(e) => set('passportIssuedOn', e.target.value || null)}
          />
        </FormField>
        <FormField labelStyle="caps" id="g-exp" label="Ngày hết hạn" error={dateError}>
          <Input
            id="g-exp"
            type="date"
            value={v.passportExpiresOn ?? ''}
            onChange={(e) => set('passportExpiresOn', e.target.value || null)}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="g-visa"
          label="Loại visa khách chọn"
          className="sm:col-span-2"
          hint={
            visaChanged
              ? 'Đổi loại visa sẽ bỏ dịch vụ visa nhân viên visa đã chọn; họ sẽ chọn lại.'
              : 'Để trống nếu khách không làm visa qua BBK.'
          }
        >
          <select
            id="g-visa"
            className={selectClass}
            value={v.visaTypeId ?? ''}
            onChange={(e) => set('visaTypeId', e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Không làm visa qua BBK</option>
            {visaTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </FormField>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 font-sans text-label tracking-[0.06em] text-ink-3">YÊU CẦU ĐẶC BIỆT</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {SPECIAL_REQUESTS.map((r) => (
              <label key={r} className="flex items-center gap-2 text-body">
                <Checkbox
                  checked={v.specialRequests.includes(r)}
                  onCheckedChange={(c) =>
                    set('specialRequests', c === true ? [...v.specialRequests, r] : v.specialRequests.filter((x) => x !== r))
                  }
                />
                {SPECIAL_REQUEST_LABEL[r]}
              </label>
            ))}
          </div>
        </fieldset>
        <FormField labelStyle="caps" id="g-note" label="Ghi chú" className="sm:col-span-2">
          <Textarea id="g-note" rows={2} value={v.specialNote ?? ''} onChange={(e) => set('specialNote', e.target.value || null)} />
        </FormField>
      </div>
    </EditSheet>
  );
}
