// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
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
});
