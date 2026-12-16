import { describe, expect, it } from 'vitest';
import { groupByAspect, highlights, percent, toneOf, uniqueQuotes, type Insight } from './market-insights';

const row = (market: string, aspect: string, score: number, extra: Partial<Insight> = {}): Insight => ({
  marketSegment: { id: market.length, name: market },
  aspect,
  score,
  groupCount: 5,
  confidence: 'STRONG',
  quotes: [],
  ...extra,
});

describe('market-insights', () => {
  it('puts the aspect with the worst score first and sorts markets inside it', () => {
    const groups = groupByAspect([
      row('Trung Quốc', 'FOOD_TASTE', 0.81),
      row('Ấn Độ', 'FOOD_DIETARY', -0.81),
      row('Malaysia', 'FOOD_DIETARY', -0.77),
    ]);
    expect(groups.map((g) => g.aspect)).toEqual(['FOOD_DIETARY', 'FOOD_TASTE']);
    expect(groups[0].rows.map((r) => r.marketSegment.name)).toEqual(['Ấn Độ', 'Malaysia']);
  });

  it('classifies tone and formats signed percentages', () => {
    expect([toneOf(0.64), toneOf(-0.15), toneOf(-0.7)]).toEqual(['good', 'mixed', 'bad']);
    expect([percent(0.81), percent(-0.015), percent(0)]).toEqual(['+81%', '-1%', '0%']);
  });

  it('drops weak rows from highlights and keeps the strongest first', () => {
    const items = [
      row('A', 'FOOD_QUALITY', 0.64),
      row('BB', 'FOOD_TASTE', 0.83),
      row('CCC', 'FOOD_DIETARY', -0.9, { confidence: 'WEAK' }),
      row('DDDD', 'FOOD_DIETARY', -0.7),
    ];
    expect(highlights(items, 'good').map((r) => r.score)).toEqual([0.83, 0.64]);
    expect(highlights(items, 'bad').map((r) => r.score)).toEqual([-0.7]);
  });

  it('removes duplicate quotes across markets and keeps the market name', () => {
    const quote = { feedbackId: 1, quotationId: 9, quote: 'No halal', quoteVi: 'Không halal' };
    const quotes = uniqueQuotes([
      row('Malaysia', 'FOOD_DIETARY', -0.77, { quotes: [quote] }),
      row('Singapore', 'FOOD_DIETARY', -0.7, {
        quotes: [{ ...quote, feedbackId: 2, quoteVi: 'không HALAL ' }],
      }),
    ]);
    expect(quotes).toHaveLength(1);
    expect(quotes[0]).toMatchObject({ market: 'Malaysia', tone: 'bad' });
  });
});
