import { formatDate } from '@/lib/format';
import type { SellerWork } from '../services/dashboard.types';

const amount = (value: number, currency: string) =>
  `${value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${currency}`;
export function SellerFinance({ finance }: { finance: NonNullable<SellerWork['monthlyFinance']> }) {
  return (
    <section aria-labelledby="seller-finance" className="flex flex-col gap-3">
      <div>
        <h2 id="seller-finance" className="text-section font-semibold text-ink">
          Kết quả báo giá tháng {finance.from.slice(5, 7)}/{finance.from.slice(0, 4)}
        </h2>
        <p className="text-caption text-ink-3">
          Theo ngày xác nhận · chỉ phiên bản đang áp dụng · {formatDate(finance.from)} –{' '}
          {formatDate(finance.to)}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border-line rounded-xl border bg-sheet p-4">
          <p className="text-caption text-ink-3">Báo giá đã chốt</p>
          <p className="mt-2 text-display font-semibold">{finance.confirmedCount}</p>
        </div>
        {(['revenue', 'grossProfit'] as const).map((key) => (
          <div key={key} className="border-line rounded-xl border bg-sheet p-4">
            <p className="text-caption text-ink-3">
              {key === 'revenue' ? 'Doanh thu báo giá' : 'Lãi gộp dự kiến'}
            </p>
            {finance.currencies.length ? (
              finance.currencies.map((c) => (
                <p
                  key={c.currencyCode}
                  className={`mt-2 font-semibold ${key === 'grossProfit' && c.grossProfit < 0 ? 'text-danger' : 'text-ink'}`}
                >
                  {amount(c[key], c.currencyCode)}
                  {key === 'grossProfit' && c.marginPct !== null && (
                    <span className="ml-2 text-caption font-normal">
                      ({c.marginPct.toLocaleString('vi-VN')}%)
                    </span>
                  )}
                </p>
              ))
            ) : (
              <p className="mt-2 text-caption text-ink-3">Chưa có báo giá chốt trong tháng.</p>
            )}
          </div>
        ))}
      </div>
      <p className="text-caption text-ink-3">
        Giá bán và vốn của báo giá đã chốt, chưa phải doanh thu thu tiền hoặc lợi nhuận thực tế. Mỗi loại tiền
        được tổng hợp riêng.
      </p>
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
      <p className="mt-1 text-caption text-ink-3">Tự động theo hạn báo giá và ngày khởi hành.</p>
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
