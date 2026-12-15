// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect, vi } from 'vitest';
import { SuggestionCard } from './SuggestionCard';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';

const candidate = {
  rank: 1,
  tourId: 7,
  name: 'Hà Nội – Hạ Long – Ninh Bình 5N4Đ',
  kind: 'TEMPLATE',
  confirmedCount: 0,
  score: 0.9,
  scoreParts: { area: 1, days: 1, stars: 1, market: 0.79, semantic: 0.92, feedback: 0.78 },
  marketFit: {
    normalized: 0.8,
    value: 0.6,
    confidence: 'STRONG',
    groupCount: 25,
    marketSegment: { id: 1, name: 'Ấn Độ' },
  },
  crossMarket: [],
  risks: [],
  strengths: [],
  estimate: null,
  estimateError: null,
  reason: 'Tour này phù hợp vì đi đủ các tỉnh yêu cầu.',
  differences: [],
} as unknown as SuggestionCandidate;

describe('SuggestionCard', () => {
  it('hides score parts and market evidence until "Xem thêm" is pressed', () => {
    const onSelect = vi.fn();
    render(
      <MemoryRouter>
        <SuggestionCard c={candidate} onSelect={onSelect} />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Tour này phù hợp/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Các phần điểm')).not.toBeInTheDocument();
    expect(screen.queryByText(/Hợp khách Ấn Độ/)).not.toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: /Xem thêm điểm và phản hồi/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Các phần điểm')).toBeInTheDocument();
    expect(screen.getByText(/Phản hồi khách: 78%/)).toBeInTheDocument();
    expect(screen.getByText(/Hợp khách Ấn Độ/)).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Ẩn bớt/ }));
    expect(screen.queryByLabelText('Các phần điểm')).not.toBeInTheDocument();
  });
});
