import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common';
import { Button } from '@/components/ui/button';

/** Nút xoá dùng chung cho mọi loại nháp: hỏi lại bằng hộp xác nhận, lỗi (vd 409) hiện ngay trong hộp. */
export function DeleteDraft({
  what,
  detail,
  run,
  refresh,
  trigger,
}: {
  what: string;
  detail: string;
  run: () => Promise<unknown>;
  refresh: QueryKey;
  trigger?: (open: () => void, pending: boolean) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const remove = useMutation({
    mutationFn: run,
    onSuccess: () => {
      setOpen(false);
      toast.success(`Đã xoá ${what}.`);
      void cache.invalidateQueries({ queryKey: refresh });
      void cache.invalidateQueries({ queryKey: ['quotation-versions'] });
      void cache.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
  return (
    <>
      {trigger ? (
        trigger(() => {
          remove.reset();
          setOpen(true);
        }, remove.isPending)
      ) : (
        <Button
          variant="ghost"
          className="text-danger"
          aria-label={`Xoá ${what}`}
          onClick={() => {
            remove.reset();
            setOpen(true);
          }}
        >
          <Trash2 aria-hidden /> Xoá
        </Button>
      )}
      <ConfirmDialog
        open={open}
        onOpenChange={(o) => !remove.isPending && setOpen(o)}
        title={`Xoá ${what}?`}
        description={`${detail} Xoá xong không khôi phục được.`}
        confirmLabel={remove.isPending ? 'Đang xoá…' : 'Xoá'}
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
