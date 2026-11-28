import { CircleCheck, CircleMinus } from 'lucide-react';
import { DestinationArt } from '@/components/common/DestinationArt';
import { cn } from '@/lib/utils';
import type { PrintLanguage } from '../../services/quotation.types';
import type { PrintModel } from '../../utils/print-content';
import { formatPrintAmount, formatPrintMoney, printCurrency } from '../../utils/print-format';
import { printChildRows } from '../../utils/print-child-rates';
import type { PrintLabels } from '../../utils/print-labels';

interface SectionProps {
  model: PrintModel;
  L: PrintLabels;
  lang: PrintLanguage;
  /** Lớp chữ tiêu đề: serif (VI/EN) hoặc Noto Serif SC (中文). */
  heading: string;
}

export function PrintItinerary({ model, L, heading }: SectionProps) {
  if (model.detail === 'price') return null;
  return (
    <section className="mt-8">
      <h2 className={cn('quote-print-heading mb-3 text-section text-ink', heading)}>{L.itinerary}</h2>
      <div className="flex flex-col gap-3">
        {model.days.map((d) => (
          <div key={d.dayNo} className="quote-print-keep">
            <div className="flex h-9 items-center gap-3 overflow-hidden bg-sheet-2 pl-3">
              <span className={cn('text-body font-semibold text-ink', heading)}>{d.heading}</span>
              <span className="text-caption text-ink-3">{d.dateText}</span>
              <DestinationArt art={d.art} className="ml-auto h-8 w-32 self-end" />
            </div>
            {model.detail === 'services'
              ? d.services.length > 0 && (
                  <ul className="flex list-disc flex-col gap-0.5 pt-2 pr-3 pl-8 text-table text-ink-2 marker:text-gold">
                    {d.services.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                    {d.meals && <li>{d.meals}</li>}
                    {d.note && <li>{d.note}</li>}
                  </ul>
                )
              : (d.overnight || d.meals || d.note) && (
                  <p className="px-3 pt-2 text-table leading-relaxed text-ink-2">
                    {[d.overnight, d.meals, d.note].filter(Boolean).join(' · ')}
                  </p>
                )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function PrintInclusions({ model, L, heading }: SectionProps) {
  const list = (title: string, items: string[], included: boolean) => (
    <div>
      <h3
        className={cn(
          'flex items-center gap-2 border-b border-rule pb-2 text-body font-semibold text-ink',
          heading,
        )}
      >
        {included ? (
          <CircleCheck aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />
        ) : (
          <CircleMinus aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />
        )}
        {title}
      </h3>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-table text-ink-2 marker:text-gold">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="quote-print-keep mt-8 grid grid-cols-2 gap-8">
      {list(L.included, model.included, true)}
      {list(L.notIncluded, model.notIncluded, false)}
    </section>
  );
}

export function PrintPricing({ model, L, lang, heading }: SectionProps) {
  const cols = model.tierColumns;
  const singles = new Set(model.options.map((o) => o.singleSupplementUsd));
  const perOptionSingle = singles.size > 1;
  const price = (v: number, big = false) => (
    <span className="whitespace-nowrap">
      <span className={cn('num text-ink', big ? cn('text-section', heading) : 'font-semibold')}>
        {formatPrintAmount(v, lang)}
      </span>
      {big && (
        <span className="ml-1 text-caption text-ink-3">
          {printCurrency(lang)}
          {L.perPax}
        </span>
      )}
    </span>
  );
  return (
    <section className="quote-print-keep mt-8">
      <h2 className={cn('quote-print-heading mb-3 text-section text-ink', heading)}>{L.priceTitle}</h2>
      {model.options.length === 0 ? (
        <p className="text-table text-ink-2">{L.noValidOption}</p>
      ) : (
        <table className="w-full table-fixed border-collapse border border-rule text-table">
          <thead>
            <tr className="bg-sheet-2 text-left text-label tracking-[0.06em] text-ink-3">
              <th className={cn('px-3 py-2 font-semibold', cols ? 'w-24' : 'w-36')}>{L.colOption}</th>
              <th className="px-3 py-2 font-semibold">{L.colHotels}</th>
              {cols ? (
                cols.map((c) => (
                  <th key={c.label} className="w-18 px-2 py-2 text-right align-bottom font-semibold">
                    {c.label}
                  </th>
                ))
              ) : (
                <th className="w-40 px-3 py-2 text-right font-semibold">{L.colPrice}</th>
              )}
              {perOptionSingle && (
                <th className="w-24 px-2 py-2 text-right align-bottom font-semibold">{L.colSingle}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {model.options.map((o) => (
              <tr key={o.code} className="border-t border-rule align-top">
                <td className="px-3 py-2.5 font-semibold text-ink">{o.label}</td>
                <td className="px-3 py-2.5 text-ink-2">
                  {o.highlights.map((h) => (
                    <span key={h} className="block">
                      {h}
                    </span>
                  ))}
                </td>
                {cols ? (
                  o.tierPrices.map((p, k) => (
                    <td key={cols[k]?.label ?? k} className="px-2 py-2.5 text-right">
                      {price(p)}
                    </td>
                  ))
                ) : (
                  <td className="px-3 py-2.5 text-right">{price(o.pricePerPaxUsd, true)}</td>
                )}
                {perOptionSingle && (
                  <td className="px-2 py-2.5 text-right">{price(o.singleSupplementUsd)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4 text-table">
        <p className="text-ink-2">
          {!perOptionSingle &&
            model.options[0] &&
            (model.singleSupplementIncluded ? (
              // E1-06: tổng phụ thu các dòng lưu trú, đã gồm trong giá — chỉ hiện khi có.
              model.options[0].singleSupplementUsd > 0 && (
                <>
                  {L.singleSupplementIncluded}:{' '}
                  <span className="num font-semibold text-ink">
                    {formatPrintMoney(model.options[0].singleSupplementUsd, lang)}
                  </span>
                </>
              )
            ) : (
              <>
                {L.singleSupplement}:{' '}
                <span className="num font-semibold text-ink">
                  {formatPrintMoney(model.options[0].singleSupplementUsd, lang)}
                </span>
                <span className="text-ink-3">{L.perPax}</span>
              </>
            ))}
        </p>
        <p className="max-w-[60%] text-right text-caption text-ink-3">
          {cols ? model.tierBasis : model.basedOn}
          {model.identicalNights && <span className="block">{L.identicalNights}</span>}
        </p>
      </div>
    </section>
  );
}

/** Bảng giá trẻ em: % trên giá mỗi khách của từng phương án, theo tuổi và việc ngủ giường riêng. */
export function PrintChildRates({ model, L, lang, heading }: SectionProps) {
  const rows = printChildRows(model, L);
  if (!rows.length) return null;
  const multi = model.options.length > 1;
  return (
    <section className="quote-print-keep mt-8">
      <h2 className={cn('quote-print-heading mb-3 text-section text-ink', heading)}>{L.childTitle}</h2>
      <table className="w-full table-fixed border-collapse border border-rule text-table">
        <thead>
          <tr className="bg-sheet-2 text-left text-label tracking-[0.06em] text-ink-3">
            <th className="px-3 py-2 font-semibold">{L.colChild}</th>
            <th className="w-32 px-3 py-2 font-semibold">{L.colChildRate}</th>
            {multi ? (
              model.options.map((o) => (
                <th key={o.code} className="w-24 px-2 py-2 text-right font-semibold">
                  {L.option(o.code)}
                </th>
              ))
            ) : (
              <th className="w-32 px-3 py-2 text-right font-semibold">{L.colPrice}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-rule align-top">
              <td className="px-3 py-2 text-ink">{r.label}</td>
              <td className="px-3 py-2 text-ink-2">{r.rate}</td>
              {r.prices.map((p, k) => (
                <td key={model.options[k]?.code ?? k} className="px-2 py-2 text-right">
                  {p === null ? (
                    <span className="text-ink-3">—</span>
                  ) : (
                    <span className="num font-semibold whitespace-nowrap text-ink">
                      {formatPrintAmount(p, lang)}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-caption text-ink-3">
        {L.childNote} ({printCurrency(lang)}
        {L.perPax})
      </p>
    </section>
  );
}

/** #176 — Bảng "Các phương án khác nhau ở đâu": khách thấy chọn phương án nào thì nhận gì, ở ngày nào, giá bao nhiêu. */
export function PrintOptionDiff({ model, L, lang, heading }: SectionProps) {
  const rows = model.optionDiff ?? [];
  if (model.options.length < 2 || rows.length === 0) return null;
  const first = model.options[0];
  return (
    <section className="quote-print-keep mt-8">
      <h2 className={cn('quote-print-heading mb-1 text-section text-ink', heading)}>{L.diffTitle}</h2>
      <p className="mb-3 text-caption text-ink-3">{L.diffIntro}</p>
      <table className="w-full table-fixed border-collapse border border-rule text-table">
        <thead>
          <tr className="bg-sheet-2 text-left text-label tracking-[0.06em] text-ink-3">
            <th className="w-16 px-2 py-2 font-semibold">{L.colDay}</th>
            <th className="w-24 px-2 py-2 font-semibold">{L.colItem}</th>
            {model.options.map((o) => (
              <th key={o.code} className="px-3 py-2 font-semibold text-ink">
                {o.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.day}-${r.item}`} className="border-t border-rule align-top">
              <td className="px-2 py-2 whitespace-nowrap text-ink-3">{r.day}</td>
              <td className="px-2 py-2 text-ink-3">{r.item}</td>
              {r.cells.map((c, k) => (
                <td key={model.options[k]?.code ?? k} className="px-3 py-2 text-ink">
                  {c}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t-2 border-rule-strong align-top">
            <td colSpan={2} className="px-2 py-2 font-semibold text-ink">
              {L.diffPrice}
            </td>
            {model.options.map((o) => {
              const delta = o.pricePerPaxUsd - first.pricePerPaxUsd;
              return (
                <td key={o.code} className="px-3 py-2">
                  <span className="num font-semibold text-ink">
                    {formatPrintAmount(o.pricePerPaxUsd, lang)}
                  </span>
                  {o.code !== first.code && delta !== 0 && (
                    <span className="block text-caption text-ink-3">
                      {delta > 0 ? '+' : '−'}
                      {formatPrintAmount(Math.abs(delta), lang)} {L.diffVsFirst(first.code)}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export function PrintTerms({ model, L, heading }: SectionProps) {
  return (
    <section className="quote-print-keep mt-8 border-t border-rule pt-5">
      <h2 className={cn('mb-2 text-body font-semibold text-ink', heading)}>{L.termsTitle}</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-caption text-ink-2 marker:text-gold">
        {model.terms.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
