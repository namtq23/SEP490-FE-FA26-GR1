import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { formatDateRange, formatDateTime } from '@/lib/format';
import type { RateVersion } from '@/features/rates/services/rate.types';

interface VersionRowProps {
  version: RateVersion;
  current: boolean;
  checked: boolean;
  disabled: boolean;
  onCheck: (on: boolean) => void;
  onOpen?: () => void;
  onComparePrevious?: () => void;
}

/** Một phiên bản: mùa · vN · trạng thái · hiệu lực · người duyệt; mở ma trận chỉ đọc / so với bản trước. */
export function VersionRow({
  version: v,
  current,
  checked,
  disabled,
  onCheck,
  onOpen,
  onComparePrevious,
}: VersionRowProps) {
  const id = `version-${v.sheetId}`;
  return (
    <li className="flex items-start gap-3 px-3 py-3">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={checked}
        disabled={disabled}
        aria-label={`Chọn ${v.contractCode ? `${v.contractCode} v${v.version} ` : `v${v.version} `}${v.addendumLabel ? `${v.addendumLabel} ` : ''}${v.seasonName} để so sánh`}
        onCheckedChange={(on) => onCheck(!!on)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="text-table font-semibold text-ink">
            {v.seasonName}
          </label>
          {/* HĐ nguyên tắc: mỗi đợt NCC chào giá là một phụ lục, nên phải thấy đợt nào khi so sánh. */}
          {v.addendumLabel && <Badge variant="neutral">{v.addendumLabel}</Badge>}
          <StatusBadge entity="priceSheet" status={v.status} />
          {v.superseded && <Badge variant="muted">Đã có bản mới hơn</Badge>}
          {current && <Badge variant="info">Đang xem</Badge>}
        </div>
        <p className="mt-0.5 text-caption text-ink-3">
          {/* Phiên bản thuộc về hợp đồng/bảng giá, nên đi liền mã HĐ chứ không gắn sau tên mùa. */}
          <span className="font-mono">{v.contractCode ? `HĐ ${v.contractCode} v${v.version}` : `v${v.version}`}</span>
          {v.effectiveFrom &&
            v.effectiveTo &&
            ` · hiệu lực ${formatDateRange(v.effectiveFrom, v.effectiveTo)}`}
          {v.approvedByName &&
            ` · ${v.approvedByName} duyệt ${v.approvedAt ? formatDateTime(v.approvedAt).slice(0, 10) : ''}`}
          {!v.approvedBy && ' · chưa duyệt'}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        {onComparePrevious && (
          <Button variant="ghost" size="sm" onClick={onComparePrevious}>
            So với bản trước
          </Button>
        )}
        {onOpen && !current && (
          <Button variant="outline" size="sm" onClick={onOpen}>
            Mở
          </Button>
        )}
      </div>
    </li>
  );
}
