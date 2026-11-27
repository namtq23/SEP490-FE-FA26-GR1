import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toursService } from '../services/tours.api';
import { baseName, copyInfo } from '../utils/tour-code';

const TIERS = ['Normal', 'Premium', 'Deluxe'];

/**
 * Nhân bản tour mẫu (vd Normal → Premium): hộp thoại cho đặt tên ngay, gợi ý theo hạng. Để trống thì
 * BE đặt "<tên> – Bản sao n" và mã <mã gốc>-BSn. Bản sao là tour riêng của người bấm, mở thẳng để sửa.
 */
export function DuplicateTourButton({
  tourId,
  tourName,
  tourCode,
  variant = 'outline',
}: {
  tourId: number;
  tourName: string;
  tourCode: string;
  variant?: 'outline' | 'link';
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const cache = useQueryClient();
  const navigate = useNavigate();
  const root = copyInfo(tourCode)?.rootCode ?? tourCode;
  const base = baseName(tourName);
  const mutation = useMutation({
    mutationFn: () => toursService.duplicate(String(tourId), name.trim() || undefined),
    onSuccess: (copy) => {
      setOpen(false);
      void cache.invalidateQueries({ queryKey: ['tours'] });
      toast.success(`Đã tạo ${copy.code} "${copy.name}" — chương trình riêng của bạn.`);
      navigate(`/tours/${copy.id}?copied=1`);
    },
  });
  return (
    <>
      <Button
        type="button"
        variant={variant}
        aria-label={`Nhân bản chương trình ${tourName}`}
        onClick={() => {
          setName('');
          mutation.reset();
          setOpen(true);
        }}
      >
        <Copy aria-hidden />
        Nhân bản
      </Button>
      <Dialog open={open} onOpenChange={(o) => !mutation.isPending && setOpen(o)}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
            className="flex flex-col gap-4"
          >
            <DialogHeader>
              <DialogTitle>Nhân bản {tourCode}</DialogTitle>
              <DialogDescription>
                Bản sao chép đủ ngày, dịch vụ và liên kết NCC, là <strong>chương trình riêng của bạn</strong> để sửa
                theo đoàn khách. Mã sẽ là <code>{root}-BS…</code> (BS = Bản sao của {root}).
              </DialogDescription>
            </DialogHeader>
            <label className="flex flex-col gap-2 text-caption">
              Tên bản sao
              <Input
                autoFocus
                maxLength={255}
                value={name}
                placeholder={`Để trống: ${base} – Bản sao n`}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 text-caption text-ink-3">
              Gợi ý theo hạng:
              {TIERS.map((tier) => (
                <Button
                  key={tier}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setName(`${base} ${tier}`)}
                >
                  {tier}
                </Button>
              ))}
            </div>
            {mutation.error && (
              <p role="alert" className="text-body text-danger">
                {mutation.error.message}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Đang nhân bản…' : 'Nhân bản & mở bản sao'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
