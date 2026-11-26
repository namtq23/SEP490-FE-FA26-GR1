import type { SellerWork } from '../services/dashboard.types';

/** Thẻ nhỏ đầu cột phải: số báo giá đã chốt trong tháng (theo ngày xác nhận). */
export function SellerFinance({ finance }: { finance: NonNullable<SellerWork['monthlyFinance']> }) {
  return (
    <section aria-labelledby="seller-finance" className="border-line rounded-xl border bg-sheet p-4">
      <h2 id="seller-finance" className="font-semibold text-ink">
        Báo giá đã chốt tháng {finance.from.slice(5, 7)}/{finance.from.slice(0, 4)}
      </h2>
      <p className="mt-2 text-display font-semibold text-ink">{finance.confirmedCount}</p>
    </section>
  );
}

export function SellerReminders({ reminders }: { reminders: NonNullable<SellerWork['reminders']> }) {
  const rows = [
    { value: reminders.expiredOffers, label: 'báo giá chờ phản hồi đã hết hạn', to: '#waiting-quotes' },
    {
      value: reminders.expiringOffers,
      label: 'báo giá hết hạn trong hôm nay hoặc 3 ngày tới',
      to: '#waiting-quotes',
    },
    { value: reminders.overdueDrafts, label: 'bản nháp đã qua ngày khởi hành', to: '#draft-quotes' },
    { value: reminders.departingSoon, label: 'đoàn khởi hành trong 7 ngày tới', to: '#departures' },
  ].filter((r) => r.value > 0);
  return (
    <section aria-labelledby="seller-reminders" className="border-line rounded-xl border bg-sheet p-4">
      <h2 id="seller-reminders" className="font-semibold text-ink">
        Cần chú ý
      </h2>
      {rows.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.label}>
              <a className="text-caption text-primary hover:underline" href={r.to}>
                {r.value} {r.label}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-caption text-ink-3">Chưa có mốc cần nhắc trong khoảng này.</p>
      )}
    </section>
  );
}
