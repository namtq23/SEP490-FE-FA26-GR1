import { useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAssignOwner, useOwnerCandidates } from '../hooks/use-partners';
import type { Partner } from '../services/partners.types';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

const REASON_MAX = 1000;

/**
 * Trưởng BP Thị trường gán sale phụ trách (lần đầu) hoặc chuyển sang sale khác (bắt buộc lý do).
 * BE chuyển kèm: ghi lịch sử; quyền với báo giá đi theo mã khách nên sale mới tiếp quản mọi báo giá của mã, báo cho hai sale.
 */
export function PartnerOwnerDialog({ partner, close }: { partner: Partner; close: () => void }) {
  const candidates = useOwnerCandidates();
  const assign = useAssignOwner(partner.id);
  const transfer = partner.owner !== null;
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const options = (candidates.data ?? []).filter((c) => c.id !== partner.owner?.id);
  const userError = userId ? undefined : 'Chọn sale nhận phụ trách.';
  const reasonError = transfer && !reason.trim() ? 'Nhập lý do chuyển giao.' : undefined;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !assign.isPending) close();
      }}
    >
      <DialogContent className={s.dialog}>
        <DialogHeader>
          <DialogTitle>{transfer ? 'Chuyển sale phụ trách' : 'Gán sale phụ trách'}</DialogTitle>
          <DialogDescription>
            {transfer
              ? `${partner.code} đang do ${partner.owner?.fullName} phụ trách. Sale mới tiếp quản mọi yêu cầu tour và báo giá của mã khách này; ${partner.owner?.fullName} sẽ không còn thấy chúng. Người tạo báo giá vẫn được ghi lại.`
              : `${partner.code} chưa có sale phụ trách. Chỉ sale phụ trách mới lập được yêu cầu tour và báo giá cho mã khách này.`}
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (userError || reasonError) return;
            assign.mutate(
              { userId: Number(userId), reason: reason.trim() || null },
              {
                onSuccess: (result) => {
                  toast.success(`Đã giao ${result.code} cho ${result.owner?.fullName ?? 'sale mới'}`);
                  close();
                },
              },
            );
          }}
        >
          <fieldset disabled={assign.isPending} className={s.fieldset}>
            <div className={s.field}>
              <span>Sale nhận phụ trách *</span>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger aria-label="Sale nhận phụ trách" className="w-full">
                  <SelectValue
                    placeholder={candidates.isPending ? 'Đang tải danh sách sale…' : 'Chọn sale'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {options.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.fullName} · {c.employeeCode} · {c.partnerCount} mã khách
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {candidates.isSuccess && !options.length && (
                <span className="text-caption text-ink-3">
                  Chưa có tài khoản Sale nào khác đang hoạt động.
                </span>
              )}
              {submitted && userError && (
                <span role="alert" className="text-caption text-danger">
                  {userError}
                </span>
              )}
            </div>
            <label className={s.field}>
              <span>Lý do{transfer ? ' *' : ' (không bắt buộc)'}</span>
              <Textarea
                value={reason}
                maxLength={REASON_MAX}
                rows={3}
                placeholder={
                  transfer ? 'Ví dụ: sale cũ nghỉ việc, chia lại khách…' : 'Ghi chú khi giao mã khách'
                }
                onChange={(e) => setReason(e.target.value)}
              />
              {submitted && reasonError && (
                <span role="alert" className="text-caption text-danger">
                  {reasonError}
                </span>
              )}
            </label>
          </fieldset>
          <PartnerError error={candidates.error ?? assign.error} />
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={assign.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={assign.isPending}>
              {assign.isPending ? 'Đang lưu…' : transfer ? 'Chuyển giao' : 'Gán sale'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
