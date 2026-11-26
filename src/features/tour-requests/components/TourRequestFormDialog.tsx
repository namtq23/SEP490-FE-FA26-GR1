import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { PartnerPicker } from '@/features/partners/components/PartnerPicker';
import type { TourRequest, TourRequestInput } from '../services/tour-requests.types';
import { TourRequestError } from './TourRequestError';
import { HttpError } from '@/lib/http-client';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useTourRequestMutation, useTourRequests } from '../hooks/use-tour-requests';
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
  const [guestTouched, setGuestTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const trimmedCode = values.requestCode.trim().toUpperCase();
  const debouncedCode = useDebouncedValue(trimmedCode, 250);
  const codeCheck = useTourRequests({ search: debouncedCode || undefined, page: 1, pageSize: 10 });
  const isLiveDuplicate =
    Boolean(debouncedCode) &&
    debouncedCode === trimmedCode &&
    (codeCheck.data?.data ?? []).some(
      (item) => item.requestCode.toUpperCase() === trimmedCode && item.id !== request?.id,
    );
  const adultCount = count(values.adultCount);
  const childCount = count(values.childCount);
  const today = new Date().toISOString().slice(0, 10);
  const pastStartDate = !!values.startDate && values.startDate < today;
  const duplicateCodeError = isLiveDuplicate
    ? 'Mã yêu cầu đã tồn tại.'
    : save.error instanceof HttpError &&
        (save.error.status === 409 || save.error.message.toLowerCase().includes('mã yêu cầu'))
      ? save.error.message
      : undefined;
  const guestError =
    (adultCount ?? 0) + (childCount ?? 0) <= 0
      ? 'Nhập ít nhất một khách.'
      : (adultCount !== null && (adultCount < 0 || adultCount > 100)) ||
          (childCount !== null && (childCount < 0 || childCount > 100))
        ? 'Số người lớn và trẻ em tối đa 100 mỗi loại.'
        : undefined;
  const showGuestError = (guestTouched || submitted) && !!guestError;
  const field = (key: keyof typeof values, label: string, max: number, type = 'text') => (
    <label className={s.field}>
      <span>{label}</span>
      <Input
        aria-label={label}
        type={type}
        min={type === 'number' ? 0 : undefined}
        max={type === 'number' ? 100 : undefined}
        maxLength={type === 'number' ? undefined : max}
        aria-invalid={(key === 'requestCode' && !!duplicateCodeError) || undefined}
        value={values[key]}
        onChange={(e) => {
          if (key === 'requestCode' && save.error) save.reset();
          if (key === 'adultCount' || key === 'childCount') setGuestTouched(true);
          let next = e.target.value;
          if (type === 'number') {
            next = next.replace(/\D/g, '');
            if (next && Number(next) > 100) next = '100';
          }
          setValues((old) => ({ ...old, [key]: next }));
        }}
      />
      {key === 'requestCode' && duplicateCodeError && (
        <span role="alert" className="text-caption text-danger">
          {duplicateCodeError}
        </span>
      )}
      {key === 'startDate' && pastStartDate && (
        <span role="note" className="text-caption text-amber-600 dark:text-amber-400">
          Ngày khởi hành dự kiến đã qua — chỉ dùng khi nhập lại yêu cầu cũ.
        </span>
      )}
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
            setSubmitted(true);
            if (!partnerAgentId || guestError || duplicateCodeError) return;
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
          {showGuestError && (
            <p role="alert" className={s.error}>
              {guestError}
            </p>
          )}
          {!duplicateCodeError && <TourRequestError error={save.error} />}
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={save.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button
              type="submit"
              disabled={
                save.isPending || !partnerAgentId || !values.requestCode.trim() || !!guestError || !!duplicateCodeError
              }
            >
              {save.isPending ? 'Đang lưu…' : request ? 'Lưu yêu cầu' : 'Ghi nhận yêu cầu'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
