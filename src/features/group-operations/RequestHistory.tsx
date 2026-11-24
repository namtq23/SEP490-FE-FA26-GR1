import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Message, Details } from './types';
import { labels } from './types';
import s from './operations-styles';
import { TransportSummary } from './TransportSummary';
const actions: Record<string, string> = {
  STATUS: 'Đổi trạng thái',
  CONFIRM: 'Partner đã đồng ý',
  DOCUMENT: 'Bổ sung hồ sơ',
  GUEST: 'Cập nhật khách',
  AMEND: 'Thay đổi yêu cầu',
  PREPARE: 'Chuẩn bị danh sách và giá visa',
};
function content(m: Message) {
  if (m.eventType === 'CHANGE_DETAILS') {
    try {
      const v = JSON.parse(m.body) as { before: Details; after: Details };
      return (
        <div className={s.grid}>
          {(['before', 'after'] as const).map((side) => (
            <div key={side}>
              <strong>{side === 'before' ? 'Trước thay đổi' : 'Sau thay đổi'}</strong>
              <p>Hạn: {v[side].deadline}</p>
              <p>{v[side].requirements}</p>
              <p>
                {v[side].rateName
                  ? `${v[side].rateName} · ${v[side].guestIds.length} khách · ${v[side].totalAmount} ${v[side].currencyCode}`
                  : v[side].route || v[side].transportSource
                    ? `${v[side].route} · ${v[side].vehicle} · ${v[side].passengerCount} khách`
                    : 'Chưa chọn danh sách và giá visa'}
              </p>
              {!!v[side].transportLines?.length && <TransportSummary details={v[side]} />}
            </div>
          ))}
        </div>
      );
    } catch {
      return 'Đã ghi nhận nội dung thay đổi.';
    }
  }
  if (m.eventType !== 'ACTION') return m.body;
  return m.body
    .replace(/^(STATUS|CONFIRM|DOCUMENT|GUEST|AMEND|PREPARE)/, (a) => actions[a] ?? a)
    .replace(
      /→ (SUBMITTED|ACCEPTED|NEEDS_INFO|PROCESSING|COMPLETED|CANCELLED|MISSING|READY|RESULT_READY|DELIVERED)/,
      (_, state: string) => '→ ' + labels[state],
    );
}
export function RequestHistory({ messages }: { messages: Message[] }) {
  const [all, setAll] = useState(false);
  return (
    <section aria-label="Trao đổi và lịch sử">
      <div className={s.toolbar}>
        <h3>Trao đổi & lịch sử ({messages.length})</h3>
        {messages.length > 3 && (
          <Button variant="outline" size="sm" onClick={() => setAll(!all)}>
            {all ? 'Thu gọn' : 'Xem toàn bộ'}
          </Button>
        )}
      </div>
      {(all ? messages : messages.slice(-3)).map((m) => (
        <div key={m.id} className={s.message}>
          <p className={s.muted}>
            {m.lastName} {m.firstName} · {new Date(m.createdAt).toLocaleString('vi-VN')} ·{' '}
            {m.eventType === 'COMMENT' ? 'Trao đổi' : 'Lịch sử'}
          </p>
          {content(m)}
        </div>
      ))}
    </section>
  );
}
