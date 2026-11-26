import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { RuleStatus } from '../../services/rule.types';

/** Switch trên dòng: Đang áp dụng ⇄ Tạm tắt. Ngoại lệ Hết hạn → vô hiệu + tooltip "Sửa hiệu lực". */
export function RuleSwitch({
  name,
  status,
  onChange,
  locked,
}: {
  name: string;
  status: RuleStatus | 'expired';
  onChange: (on: boolean) => void;
  /** Quy tắc của bộ phận khác: chỉ xem trạng thái. */
  locked?: boolean;
}) {
  if (locked) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Switch
              checked={status === 'active'}
              disabled
              aria-label={`${name}: thuộc bộ phận khác, chỉ xem`}
            />
          </span>
        </TooltipTrigger>
        <TooltipContent>Thuộc bộ phận khác — chỉ Tổng quản bật/tắt được</TooltipContent>
      </Tooltip>
    );
  }
  if (status === 'expired') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Switch checked={false} disabled aria-label={`${name}: hết hạn`} />
          </span>
        </TooltipTrigger>
        <TooltipContent>Hết hạn — gia hạn bằng "Sửa hiệu lực"</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Switch
      checked={status === 'active'}
      onCheckedChange={onChange}
      aria-label={`${status === 'active' ? 'Tạm tắt' : 'Bật'} ${name}`}
    />
  );
}
