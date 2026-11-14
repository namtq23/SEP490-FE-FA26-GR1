import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { toursService } from '../services/tours.api';

/**
 * Nhân bản tour mẫu (vd Normal → Premium). Seller nào xem được tour cũng nhân bản được;
 * bản sao thuộc về người bấm, mở thẳng trang chi tiết để sửa.
 */
export function DuplicateTourButton({
  tourId,
  tourName,
  variant = 'outline',
}: {
  tourId: number;
  tourName: string;
  variant?: 'outline' | 'link';
}) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: () => toursService.duplicate(String(tourId)),
    onSuccess: (copy) => {
      void cache.invalidateQueries({ queryKey: ['tours'] });
      toast.success(`Đã tạo "${copy.name}". Bạn có thể đổi tên và sửa dịch vụ.`);
      navigate(`/tours/${copy.id}`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Không nhân bản được tour.'),
  });
  return (
    <Button
      type="button"
      variant={variant}
      disabled={mutation.isPending}
      aria-label={`Nhân bản tour ${tourName}`}
      onClick={() => mutation.mutate()}
    >
      <Copy aria-hidden />
      {mutation.isPending ? 'Đang nhân bản…' : 'Nhân bản'}
    </Button>
  );
}
