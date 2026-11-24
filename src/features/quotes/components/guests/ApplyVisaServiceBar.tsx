import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useApplyVisaService, useVisaServices } from '../../hooks/use-quotation-guests';
import type { GuestList } from '../../services/quotation-guests.api';
import { visaServiceLabel } from '../../utils/visa-service-label';

function ApplyRow({ quoteId, visaTypeId, name, count }: { quoteId: string; visaTypeId: number; name: string; count: number }) {
  const services = useVisaServices(quoteId, visaTypeId);
  const apply = useApplyVisaService(quoteId);
  const [picked, setPicked] = useState('');
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-56 text-body text-ink">
        {name} <span className="text-ink-3">· {count} khách</span>
      </span>
      <select
        aria-label={`Dịch vụ visa cho mọi khách loại ${name}`}
        className="h-8 min-w-72 flex-1 rounded-md border border-input bg-transparent px-2 text-caption"
        value={picked}
        onChange={(e) => setPicked(e.target.value)}
      >
        <option value="">{services.isPending ? 'Đang tải…' : '— Chọn dịch vụ visa của NCC —'}</option>
        {services.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {visaServiceLabel(s)}
          </option>
        ))}
      </select>
      <Button
        size="sm"
        disabled={!picked || apply.isPending}
        onClick={() => apply.mutate({ visaTypeId, visaServiceId: Number(picked) }, { onSuccess: () => setPicked('') })}
      >
        Áp cho cả đoàn
      </Button>
    </div>
  );
}

/** UC-D03: chọn một dịch vụ visa cho mọi khách cùng loại visa (khách nào khác quốc tịch thì chọn riêng ở bảng). */
export function ApplyVisaServiceBar({ quoteId, summary }: { quoteId: string; summary: GuestList['summary'] }) {
  if (summary.byVisaType.length === 0) return null;
  return (
    <section className="flex flex-col gap-2 rounded-md border border-rule bg-sheet p-4" aria-label="Cập nhật visa theo loại">
      <h3 className="font-serif text-body font-semibold text-ink">Cập nhật visa theo loại</h3>
      {summary.byVisaType.map((t) => (
        <ApplyRow key={t.visaTypeId} quoteId={quoteId} visaTypeId={t.visaTypeId} name={t.name} count={t.count} />
      ))}
    </section>
  );
}
