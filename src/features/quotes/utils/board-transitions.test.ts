import { describe, expect, it } from 'vitest';
import type { QuotationStatus } from '../services/quotation.types';
import { BOARD_COLUMNS, getDragTransition, needsReasonDialog } from './board-transitions';

const VALID: Record<string, 'send' | 'review' | 'confirm' | 'cancel'> = {
  'draft→sent': 'send',
  'sent→under_review': 'review',
  'sent→confirmed': 'confirm',
  'sent→cancelled': 'cancel',
  'under_review→confirmed': 'confirm',
  'under_review→cancelled': 'cancel',
};

describe('board-transitions', () => {
  it('has exactly the 5 real statuses as columns, in order', () => {
    expect(BOARD_COLUMNS).toEqual(['draft', 'sent', 'under_review', 'confirmed', 'cancelled']);
  });

  it('matches the full 5x5 matrix against QuoteActions-derived rules', () => {
    for (const from of BOARD_COLUMNS) {
      for (const to of BOARD_COLUMNS) {
        const key = `${from}→${to}`;
        const expected = from === to ? null : VALID[key] ?? null;
        expect(getDragTransition(from, to)).toBe(expected);
      }
    }
  });

  it('never allows dropping on the same column', () => {
    for (const s of BOARD_COLUMNS) {
      expect(getDragTransition(s, s)).toBeNull();
    }
  });

  it('terminal statuses (confirmed, cancelled) accept no transition out', () => {
    const terminal: QuotationStatus[] = ['confirmed', 'cancelled'];
    for (const from of terminal) {
      for (const to of BOARD_COLUMNS) {
        expect(getDragTransition(from, to)).toBeNull();
      }
    }
  });

  it('only "send" skips the reason dialog', () => {
    expect(needsReasonDialog('send')).toBe(false);
    expect(needsReasonDialog('review')).toBe(true);
    expect(needsReasonDialog('confirm')).toBe(true);
    expect(needsReasonDialog('cancel')).toBe(true);
  });
});
