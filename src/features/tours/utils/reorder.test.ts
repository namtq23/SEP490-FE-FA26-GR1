import { describe, expect, it } from 'vitest';
import { dropIndex, moveItem, swapItems } from './reorder';

describe('moveItem', () => {
  it('moves down and up without mutating the source', () => {
    const list = ['a', 'b', 'c', 'd'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(list).toEqual(['a', 'b', 'c', 'd']);
  });
  it('ignores out-of-range indexes', () => {
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
  });
});

describe('dropIndex', () => {
  // Bốn dòng cao 50px: giữa dòng ở 25, 75, 125, 175.
  const mids = [25, 75, 125, 175];
  it('stays in place until the pointer passes a neighbour midpoint', () => {
    expect(dropIndex(mids, 70, 1)).toBe(1);
    expect(dropIndex(mids, 80, 1)).toBe(1);
  });
  it('moves down past later rows', () => {
    expect(dropIndex(mids, 130, 1)).toBe(2);
    expect(dropIndex(mids, 500, 1)).toBe(3);
  });
  it('moves up past earlier rows', () => {
    expect(dropIndex(mids, 20, 2)).toBe(0);
    expect(dropIndex(mids, 60, 2)).toBe(1);
  });
});

describe('swapItems', () => {
  it('swaps two positions and keeps the others in place', () => {
    const days = [1, 2, 3, 4, 5];
    expect(swapItems(days, 1, 4)).toEqual([1, 5, 3, 4, 2]);
    expect(days).toEqual([1, 2, 3, 4, 5]);
  });
  it('ignores same or out-of-range positions', () => {
    expect(swapItems([1, 2], 0, 0)).toEqual([1, 2]);
    expect(swapItems([1, 2], 0, 5)).toEqual([1, 2]);
  });
});
