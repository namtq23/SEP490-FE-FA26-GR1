import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { toursService } from '../services/tours.api';

/**
 * Xoá chương trình mẫu của chính mình (vd bản sao nhân bản nhầm). Chỉ hiện cho người tạo; BE còn chặn
 * tour đã dùng tạo báo giá (409) — lỗi hiện ngay trong hộp xác nhận.
 */
export function DeleteTourButton({
  tourId,
  tourName,
  variant = 'outline',
  redirectTo,
}: {
  tourId: number;
  tourName: string;
  variant?: 'outline' | 'link';
  /** Trang chuyển tới sau khi xoá (trang chi tiết → danh sách); bỏ trống thì ở lại. */
  redirectTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: () => toursService.remove(String(tourId)),
    onSuccess: () => {
      setOpen(false);
      cache.removeQueries({ queryKey: ['tour'], predicate: (q) => q.queryKey[2] === String(tourId) });
      void cache.invalidateQueries({ queryKey: ['tours'] });
      toast.success(`Đã xoá "${tourName}".`);
      if (redirectTo) navigate(redirectTo);
    },
  });
  return (
    <>
      <Button
        type="button"
        variant={variant}
        className="text-danger"
        aria-label={`Xoá chương trình ${tourName}`}
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden />
        Xoá
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => !remove.isPending && setOpen(o)}
        title={`Xoá chương trình "${tourName}"?`}
        description="Xoá cả các ngày và dịch vụ trong chương trình mẫu này. Báo giá đã tạo trước đó không bị ảnh hưởng, nhưng chương trình đã dùng tạo báo giá thì không xoá được. Xoá xong không khôi phục được."
        confirmLabel={remove.isPending ? 'Đang xoá…' : 'Xoá chương trình'}
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.error && (
          <p role="alert" className="text-body text-danger">
            {remove.error.message}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
