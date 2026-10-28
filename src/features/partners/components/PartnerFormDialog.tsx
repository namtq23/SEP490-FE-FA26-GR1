import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { usePartnerMutation } from '../hooks/use-partners';
import type { Partner, PartnerInput } from '../services/partners.types';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

export function PartnerFormDialog({ partner, close }: { partner?: Partner; close: () => void }) {
  const navigate = useNavigate();
  const save = usePartnerMutation(partner?.id);
  const [values, setValues] = useState<PartnerInput>({
    code: partner?.code ?? '',
    name: partner?.name ?? '',
    country: partner?.country ?? '',
    contactName: partner?.contactName ?? '',
    email: partner?.email ?? '',
    phone: partner?.phone ?? '',
  });
  const field = (key: keyof PartnerInput, label: string, max: number, required = false, type = 'text') => (
    <label className={s.field}>
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      <Input
        aria-label={label}
        type={type}
        required={required}
        maxLength={max}
        value={values[key] ?? ''}
        pattern={key === 'code' ? '[A-Za-z0-9_-]+' : undefined}
        title={key === 'code' ? 'Mã chỉ gồm chữ, số, gạch ngang hoặc gạch dưới' : undefined}
        onChange={(e) => setValues((old) => ({ ...old, [key]: e.target.value }))}
      />
    </label>
  );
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
          onSubmit={(e) => {
            e.preventDefault();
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
            {field('code', 'Mã đối tác', 50, true)}
            {field('name', 'Tên đối tác', 255, true)}
            {field('country', 'Quốc gia', 100)}
            {field('contactName', 'Người liên hệ', 150)}
            {field('email', 'Email', 255, false, 'email')}
            {field('phone', 'Điện thoại', 30)}
          </fieldset>
          <PartnerError error={save.error} />
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={save.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={save.isPending || !values.name.trim() || !values.code.trim()}>
              {save.isPending ? 'Đang lưu…' : partner ? 'Lưu đối tác' : 'Tạo đối tác'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
