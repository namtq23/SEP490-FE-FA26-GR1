import { useState } from 'react';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePaxTierPricing } from '../../hooks/use-quotation-pricing';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { isOptionCode, toTierRows } from '../../services/quotation-pax-tiers.adapter';
import type { OptionCode } from '../../services/quotation.types';
import type { QuotationCommand } from '../../services/quotation-workspace.api';
import { PaxTierEditor } from '../compare/PaxTierEditor';
import { PaxTierTable } from '../compare/PaxTierTable';

/**
 * Giá bán/khách theo bậc số khách cho báo giá thật: BE chạy lại quy tắc giá theo cỡ đoàn từng bậc
 * (FOC đoàn 1/15, số phòng, xe đổi loại ghế). Tải khi mở; sửa bậc lưu vào báo giá.
 */
export function ApiPaxTiers({
  quotationId,
  detail,
  editable,
  pending,
  run,
}: {
  quotationId: string;
  detail: BackendQuotationDetail;
  editable: boolean;
  pending: boolean;
  run: (command: QuotationCommand) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const query = usePaxTierPricing(quotationId, open);
  const data = query.data;
  const selected = (data?.options.find((o) => o.isSelected)?.code ?? 'A') as OptionCode;
  const names = new Map(
    (data?.options ?? []).filter((o) => isOptionCode(o.code)).map((o) => [o.code as OptionCode, o.name]),
  );

  return (
    <div className="mt-3 border-t border-rule pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(!open)}>
          <Users aria-hidden className="size-3.5" />
          {open ? 'Ẩn giá theo bậc khách' : 'Giá theo bậc khách'}
        </Button>
        {open && editable && (
          <Button size="sm" variant="outline" disabled={pending || !data} onClick={() => setEditing(true)}>
            Sửa bậc
          </Button>
        )}
        {open && data?.usingDefaultTiers && (
          <span className="text-caption text-ink-3">Đang dùng bậc mặc định</span>
        )}
      </div>
      {open && (
        <div className="mt-2">
          {query.isError ? (
            <p className="text-caption text-danger">Chưa tính được giá theo bậc khách.</p>
          ) : (
            <PaxTierTable
              rows={data ? toTierRows(data, detail) : undefined}
              names={names}
              floorPct={data?.marginFloorPct ?? null}
              selected={selected}
              pax={detail.payingGuestCount}
            />
          )}
        </div>
      )}
      {data && (
        <PaxTierEditor
          open={editing}
          onOpenChange={setEditing}
          tiers={data.tiers.map((t) => ({ min: t.min, max: t.max }))}
          focPerPaying={15}
          focLocked
          onSave={async (tiers) => {
            run({
              kind: 'paxTiers',
              tiers: tiers.map((t) => ({ minPayingGuests: t.min, maxPayingGuests: t.max })),
            });
            return true;
          }}
        />
      )}
    </div>
  );
}
