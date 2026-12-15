// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect } from 'vitest';
import { SuggestionMarket } from './SuggestionMarket';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';
describe('market evidence', () => {
  it('keeps old suggestions usable without market data', () => {
    const { container } = render(<SuggestionMarket c={{} as SuggestionCandidate} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('labels weak evidence as reference and shows independent group count', () => {
    render(
      <SuggestionMarket
        c={
          {
            marketFit: { normalized: 0.7, value: 0.4, confidence: 'WEAK', groupCount: 1 },
            crossMarket: [],
            risks: [],
            strengths: [],
          } as unknown as SuggestionCandidate
        }
      />,
    );
    expect(screen.getByText(/Tham khảo/)).toHaveTextContent('1 đoàn');
  });
  it('names the request market in the band', () => {
    render(
      <SuggestionMarket
        c={
          {
            marketFit: {
              normalized: 0.8,
              value: 0.6,
              confidence: 'STRONG',
              groupCount: 3,
              marketSegment: { id: 1, name: 'Ấn Độ' },
            },
            crossMarket: [],
            risks: [],
            strengths: [],
          } as unknown as SuggestionCandidate
        }
      />,
    );
    expect(screen.getByText(/Hợp khách Ấn Độ/)).toHaveTextContent('3 đoàn');
  });
  it('keeps evidence compact: Vietnamese aspect, one quote per item, deduped, counts instead of ids', () => {
    const q = (feedbackId: number, quote: string) => ({ feedbackId, quotationId: 9, quote, quoteVi: null });
    const target = (id: number, name: string) => ({ type: 'ATTRACTION', id, name });
    render(
      <MemoryRouter>
        <SuggestionMarket
          c={
            {
              marketFit: { normalized: 0.8, value: 0.6, confidence: 'STRONG', groupCount: 44 },
              crossMarket: [],
              risks: [
                {
                  target: target(1, 'Làng đá'),
                  aspect: 'SHOPPING',
                  groupCount: 20,
                  feedbackIds: [1, 2, 3],
                  quotes: [q(1, 'Bỏ mua sắm'), q(2, 'bỏ mua sắm '), q(3, 'Quá lâu')],
                },
                { target: target(2, 'A'), aspect: 'GUIDE', groupCount: 1, feedbackIds: [4], quotes: [] },
                { target: target(3, 'B'), aspect: 'ROUTE', groupCount: 1, feedbackIds: [5], quotes: [] },
              ],
              strengths: [
                { target: target(4, 'Xe'), aspect: 'TRANSPORT', groupCount: 44, feedbackIds: [6, 7, 8] },
              ],
            } as unknown as SuggestionCandidate
          }
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Rủi ro (3)')).toBeInTheDocument();
    expect(screen.getByText(/· Mua sắm · 20 đoàn/)).toBeInTheDocument();
    expect(screen.getAllByText(/bỏ mua sắm/i)).toHaveLength(1);
    expect(screen.getByText('+1 ý kiến khác')).toBeInTheDocument();
    expect(screen.getByText('Xem thêm 1 mục')).toBeInTheDocument();
    expect(screen.getByText('3 phản hồi')).toBeInTheDocument();
    expect(screen.queryByText(/\[Phản hồi #/)).not.toBeInTheDocument();
  });
});
