import { Send, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Sale biết ngay báo giá của mình gửi thẳng cho khách được hay phải qua Trưởng BP Thị trường duyệt (quyền
 * `quotation.send_direct`, Quản trị chỉnh ở Vai trò & quyền). Nằm trong dòng mô tả của tiêu đề (thẻ <p>).
 */
export function SendModeBadge({ direct }: { direct: boolean }) {
  const Icon = direct ? Send : ShieldCheck;
  return (
    <span
      className={cn(
        'ml-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 align-middle text-caption',
        direct
          ? 'border-primary/30 bg-primary-wash text-primary-ink'
          : 'border-gold/40 bg-gold-wash text-gold-ink',
      )}
      title={
        direct
          ? 'Bạn có quyền gửi báo giá thẳng cho khách, không cần Trưởng BP Thị trường duyệt.'
          : 'Bạn chưa có quyền gửi thẳng: báo giá phải được Trưởng BP Thị trường duyệt rồi mới gửi khách.'
      }
    >
      <Icon aria-hidden className="size-3" />
      {direct ? 'Gửi thẳng cho khách' : 'Cần Trưởng BP Thị trường duyệt trước khi gửi'}
    </span>
  );
}
