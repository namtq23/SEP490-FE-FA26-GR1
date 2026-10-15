import { clsx } from 'clsx';
import { formatAmount, formatDateRange } from '@/lib/format';
import type { Currency, ServiceType } from '@/types/common';

/** Tiêu đề HĐ theo loại dịch vụ (trang mẫu thay cho bản scan PDF). */
const TITLES: Record<ServiceType, string> = {
  hotel: 'Hợp đồng giá phòng',
  vehicle: 'Hợp đồng vận chuyển',
  restaurant: 'Hợp đồng suất ăn',
  attraction: 'Hợp đồng vé tham quan',
  visa: 'Hợp đồng dịch vụ visa',
};

export interface ContractPriceRow {
  id: string;
  label: string;
  values: (number | null)[];
}

interface ContractPageMockProps {
  code: string;
  supplierName: string;
  serviceType: ServiceType;
  season: { name: string; startDate: string; endDate: string };
  page: number;
  pages: number;
  /** Trang có bảng giá (mặc định trang 3). */
  pricePage: number;
  columns: string[];
  rows: ContractPriceRow[];
  currency: Currency;
  highlightRow?: number;
}

/** Trang hợp đồng giả lập (bản scan thật nằm ở kho file khi nối API): tiêu đề, dòng chữ mờ, bảng giá. */
export function ContractPageMock(p: ContractPageMockProps) {
  const lines = (n: number, key: string) =>
    Array.from({ length: n }, (_, i) => (
      <div
        key={`${key}-${i}`}
        className={clsx('h-2 rounded-sm bg-sheet-2', i % 3 === 2 ? 'w-3/5' : 'w-full')}
      />
    ));
  return (
    <article
      aria-label={`${p.code} trang ${p.page}/${p.pages}`}
      className="mx-auto flex w-full max-w-[560px] flex-col gap-4 border border-rule bg-sheet px-8 py-8"
    >
      {p.page === 1 || p.page === p.pricePage ? (
        <header className="flex flex-col items-center gap-1 border-b border-rule pb-4 text-center">
          <h3 className="font-serif text-body font-semibold text-ink uppercase">{TITLES[p.serviceType]}</h3>
          <span className="font-mono text-mono text-ink-3">{p.code}</span>
          <span className="text-caption text-gold-ink">
            Mùa: {p.season.name} · {formatDateRange(p.season.startDate, p.season.endDate)}
          </span>
        </header>
      ) : null}
      <div className="flex flex-col gap-2">{lines(5, 'a')}</div>
      {p.page === p.pricePage && (
        <table className="w-full border border-rule text-caption">
          <thead className="bg-sheet-2 text-ink-2">
            <tr>
              <th className="px-2 py-1.5 text-left font-semibold">Hạng mục</th>
              {p.columns.map((c) => (
                <th key={c} className="px-2 py-1.5 text-right font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.rows.map((r, i) => (
              <tr
                key={r.id}
                className={clsx('border-t border-rule', i === p.highlightRow && 'bg-gold-wash text-gold-ink')}
              >
                <td className="px-2 py-1">{r.label}</td>
                {r.values.map((v, j) => (
                  <td key={j} className="num px-2 py-1">
                    {v === null ? '—' : formatAmount(v, p.currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex flex-col gap-2">{lines(4, 'b')}</div>
      <footer className="mt-6 flex items-end justify-between border-t border-rule pt-3 text-caption text-ink-3">
        <span>
          <span className="block font-semibold text-ink-2">Đại diện bên A</span>
          {p.supplierName}
        </span>
        <span>
          Trang {p.page}/{p.pages}
        </span>
      </footer>
    </article>
  );
}
