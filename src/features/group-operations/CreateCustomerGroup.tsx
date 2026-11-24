import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Options } from './types';
import s from './operations-styles';
export function CreateCustomerGroup({
  options,
  save,
  pending,
}: {
  options?: Options;
  save: (path: string, input: object) => Promise<unknown>;
  pending: boolean;
}) {
  const [quoteId, setQuoteId] = useState('');
  const q = options?.quotations.find((q) => q.id === Number(quoteId));
  return (
    <details className={s.card}>
      <summary>Tạo đoàn khách từ báo giá đã chốt</summary>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save('/customer-groups', {
            name: f.get('name'),
            quotationId: Number(quoteId),
            isDemo: f.has('demo'),
          });
        }}
      >
        <label>
          Báo giá của tôi
          <select
            aria-label="Báo giá của tôi"
            required
            value={quoteId}
            onChange={(e) => setQuoteId(e.target.value)}
          >
            <option value="">Chọn báo giá đã chốt</option>
            {options?.quotations.map((q) => (
              <option key={q.id} value={q.id}>
                {q.quotationNumber} · v{q.versionNumber} ·{' '}
                {options.partners.find((p) => p.id === q.partnerAgentId)?.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tên đoàn
          <input name="name" required maxLength={200} placeholder="Ví dụ: Đoàn gia đình tháng 12" />
        </label>
        {q && (
          <div className={`${s.notice} ${s.wide}`}>
            <strong>{options?.partners.find((p) => p.id === q.partnerAgentId)?.name}</strong>
            <p>
              {q.startDate} → {q.endDate}
            </p>
          </div>
        )}
        <label className={s.inline}>
          <input type="checkbox" name="demo" />
          Đánh dấu [MẪU DEMO] để thử chức năng
        </label>
        <Button disabled={pending || !q}>Tạo đoàn khách</Button>
      </form>
      {options?.quotations.length === 0 && (
        <p>Chưa có báo giá đã chốt. Xác nhận báo giá trước khi tạo đoàn khách.</p>
      )}
    </details>
  );
}
