import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { statusIcon, statusMeta, type StatusEntity, type StatusOf } from './status-map';

interface StatusBadgeProps<E extends StatusEntity> {
  entity: E;
  status: StatusOf<E>;
  /** Phần đuôi sau nhãn, vd "· còn 24 ngày". */
  suffix?: string;
  className?: string;
}

/**
 * Nhãn trạng thái dạng viên thuốc: nền nhạt + viền mảnh cùng màu, icon 14px + chữ. Mỗi nhóm trạng thái một sắc
 * (Nháp xám · Chờ cam · Đã gửi tím · Thành công xanh lá · Lỗi đỏ · Hết hạn xám nhạt). Đầu vào (đối tượng, trạng thái).
 */
export function StatusBadge<E extends StatusEntity>({
  entity,
  status,
  suffix,
  className,
}: StatusBadgeProps<E>) {
  const meta = statusMeta(entity, status);
  const Icon = statusIcon(meta);
  return (
    <Badge
      variant={meta.variant}
      className={cn('gap-1.5 px-2.5 py-1 [&>svg]:size-3.5', className)}
    >
      <Icon aria-hidden strokeWidth={2} />
      <span>
        {/* Badge viết thường chữ đầu ("chờ duyệt"); nhãn gốc trong status-map vẫn viết hoa cho tab/bộ lọc. */}
        {meta.label.charAt(0).toLocaleLowerCase('vi') + meta.label.slice(1)}
        {suffix ? ` ${suffix}` : ''}
      </span>
    </Badge>
  );
}
