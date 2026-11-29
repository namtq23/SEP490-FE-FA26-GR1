import { useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useBulkTransferOwner, useOwnerCandidates } from '../hooks/use-partners';
import type { OwnerCandidate } from '../services/partners.types';
import { PartnerError } from './PartnerError';
import s from './PartnerUi.module.css';

/**
 * Chuyển toàn bộ mã khách của một sale sang sale khác (vd sale nghỉ việc) — Trưởng BP Thị trường.
 * Quản trị chỉ ngưng hoạt động được tài khoản Sale sau khi sale đó không còn mã khách nào.
 */
export function BulkTransferDialog({ from, close }: { from: OwnerCandidate; close: () => void }) {
  const candidates = useOwnerCandidates();
  const transfer = useBulkTransferOwner();
  const [toUserId, setToUserId] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const options = (candidates.data ?? []).filter((c) => c.id !== from.id);
  const toError = toUserId ? undefined : 'Chọn sale nhận.';
  const reasonError = reason.trim() ? undefined : 'Nhập lý do chuyển giao.';

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !transfer.isPending) close();
      }}
    >
      <DialogContent className={s.dialog}>
        <DialogHeader>
          <DialogTitle>Chuyển toàn bộ mã khách của {from.fullName}</DialogTitle>
          <DialogDescription>
            {from.partnerCount} mã khách sẽ chuyển sang sale nhận, kèm mọi yêu cầu tour; sale nhận được thêm
            vào các báo giá còn mở. Người tạo báo giá giữ nguyên.
          </DialogDescription>
        </DialogHeader>
        <form
          className={s.form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (toError || reasonError) return;
            transfer.mutate(
              { fromUserId: from.id, toUserId: Number(toUserId), reason: reason.trim() },
              {
                onSuccess: (r) => {
                  const to = options.find((c) => String(c.id) === toUserId);
                  toast.success(
                    `Đã chuyển ${r.transferredCount} mã khách sang ${to?.fullName ?? 'sale nhận'}` +
                      (r.sharedQuotationCount
                        ? ` · ${r.sharedQuotationCount} báo giá còn mở được chia sẻ`
                        : ''),
                  );
                  close();
                },
              },
            );
          }}
        >
          <fieldset disabled={transfer.isPending} className={s.fieldset}>
            <div className={s.field}>
              <span>Sale nhận *</span>
              <Select value={toUserId} onValueChange={setToUserId}>
                <SelectTrigger aria-label="Sale nhận" className="w-full">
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
              {submitted && toError && (
                <span role="alert" className="text-caption text-danger">
                  {toError}
                </span>
              )}
            </div>
            <label className={s.field}>
              <span>Lý do *</span>
              <Textarea
                value={reason}
                maxLength={1000}
                rows={3}
                placeholder="Ví dụ: sale nghỉ việc từ 01/12"
                onChange={(e) => setReason(e.target.value)}
              />
              {submitted && reasonError && (
                <span role="alert" className="text-caption text-danger">
                  {reasonError}
                </span>
              )}
            </label>
          </fieldset>
          <PartnerError error={candidates.error ?? transfer.error} />
          <div className={s.actions}>
            <Button variant="outline" type="button" disabled={transfer.isPending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={transfer.isPending}>
              {transfer.isPending ? 'Đang chuyển…' : 'Chuyển toàn bộ'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
