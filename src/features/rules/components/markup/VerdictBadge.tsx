import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { MarkupVerdict } from '../../utils/markup-analysis';

const VERDICT: Record<
  Exclude<MarkupVerdict, 'none'>,
  { label: string; variant: 'success' | 'danger' | 'gold'; icon: typeof Check }
> = {
  within: { label: 'Trong khoảng', variant: 'success', icon: Check },
  below: { label: 'Dưới khoảng', variant: 'danger', icon: ArrowDown },
  above: { label: 'Trên khoảng', variant: 'gold', icon: ArrowUp },
};

/** Đánh giá markup thực tế so với khoảng mục tiêu (chữ + icon, không chỉ màu). */
export function VerdictBadge({ verdict }: { verdict: MarkupVerdict }) {
  if (verdict === 'none') return <span className="text-caption text-ink-3">Chưa có số</span>;
  const v = VERDICT[verdict];
  const Icon = v.icon;
  return (
    <Badge variant={v.variant} className="gap-1">
      <Icon aria-hidden /> {v.label}
    </Badge>
  );
}
