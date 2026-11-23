import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { PartnerPicker } from '@/features/partners/components/PartnerPicker';
import { useTourRequestMutation } from '../hooks/use-tour-requests';
import type { TourRequest, TourRequestInput } from '../services/tour-requests.types';
import { TourRequestError } from './TourRequestError';
import s from './TourRequestUi.module.css';

const count = (value: string) => (value.trim() ? Number(value) : null);

export function TourRequestFormDialog({ request, close }: { request?: TourRequest; close: () => void }) {
  const navigate = useNavigate();
  const save = useTourRequestMutation(request?.id);
  const [partnerAgentId, setPartnerAgentId] = useState(request?.partnerAgentId);
  const [values, setValues] = useState({
    requestCode: request?.requestCode ?? '',
    startDate: request?.startDate ?? '',
    adultCount: request?.adultCount?.toString() ?? '',
    childCount: request?.childCount?.toString() ?? '',
    requirements: request?.requirements ?? '',
  });
  const adultCount = count(values.adultCount);
  const childCount = count(values.childCount);
  const guestError = (adultCount ?? 0) + (childCount ?? 0) > 0 ? undefined : 'Nhập ít nhất một khách.';
  const field = (key: keyof typeof values, label: string, max: number, type = 'text') => (
    <label className={s.field}>
      <span>{label}</span>
      <Input
        aria-label={label}
        type={type}
        min={type === 'number' ? 0 : undefined}
        max={type === 'number' ? 10000 : undefined}
        maxLength={type === 'number' ? undefined : max}
        value={values[key]}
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
          <DialogTitle>{request ? 'Sửa yêu cầu tour' : 'Ghi nhận yêu cầu tour'}</DialogTitle>
          <DialogDescription>
            Ghi lại yêu cầu đối tác gửi để lập tour và báo giá đúng số khách, ngày khởi hành.
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            if (!partnerAgentId || guestError) return;
            const input: TourRequestInput = {
              partnerAgentId,
              requestCode: values.requestCode.trim().toUpperCase(),
              startDate: values.startDate || null,
              adultCount,
              childCount,
              requirements: values.requirements.trim() || null,
            };
            save.mutate(
              { kind: 'save', input },
              {
                onSuccess: (result) => {
                  if (!result) return;
                  toast.success(request ? 'Đã cập nhật yêu cầu tour' : 'Đã ghi nhận yêu cầu tour');
                  close();
                  if (!request) void navigate(`/tour-requests/${result.id}`);
                },
              },
            );
          }}
        >
          <fieldset disabled={save.isPending} className={`${s.fieldset} ${s.grid}`}>
            <div className={s.field}>
              <span>Đối tác gửi *</span>
              <PartnerPicker
                id="tour-request-partner"
                value={partnerAgentId}
                onChange={(partner) => setPartnerAgentId(partner?.id)}
                disabled={save.isPending}
                invalid={!partnerAgentId}
              />
            </div>
            {field('requestCode', 'Mã yêu cầu *', 50)}
            {field('startDate', 'Ngày khởi hành dự kiến', 0, 'date')}
            {field('adultCount', 'Người lớn', 0, 'number')}
            {field('childCount', 'Trẻ em', 0, 'number')}
          </fieldset>
          <label className={s.field}>
            <span>Yêu cầu cụ thể</span>
            <Textarea
              aria-label="Yêu cầu cụ thể"
              maxLength={2000}
              value={values.requirements}
              onChange={(e) => setValues((old) => ({ ...old, requirements: e.target.value }))}
              placeholder="Ví dụ: 4 sao gần biển, ăn chay 3 suất, đón sân bay Nội Bài…"
            />
          </label>
          {guestError && (
            <p role="alert" className={s.error}>
              {guestError}
            </p>
          )}
          <TourRequestError error={save.error} />
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={save.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={save.isPending || !partnerAgentId || !values.requestCode.trim() || !!guestError}
            >
              {save.isPending ? 'Đang lưu…' : request ? 'Lưu yêu cầu' : 'Ghi nhận yêu cầu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
