import { describe, expect, it } from 'vitest';
import { tourQueryFromParams } from './tour-filters';

describe('tourQueryFromParams', () => {
  it('maps duration groups to a day range', () => {
    expect(tourQueryFromParams(new URLSearchParams('days=3-4'))).toMatchObject({ minDays: 3, maxDays: 4 });
    expect(tourQueryFromParams(new URLSearchParams('days=8-plus'))).toMatchObject({
      minDays: 8,
      maxDays: undefined,
    });
  });
  it('ignores unknown duration groups and invalid creators', () => {
    const q = tourQueryFromParams(new URLSearchParams('days=99&by=abc'));
    expect(q.minDays).toBeUndefined();
    expect(q.createdBy).toBeUndefined();
  });
  it('keeps search, page and creator', () => {
    expect(tourQueryFromParams(new URLSearchParams('q= hue &by=me&page=3'))).toEqual({
      page: 3,
      pageSize: 20,
      search: 'hue',
      minDays: undefined,
      maxDays: undefined,
      createdBy: 'me',
      status: undefined,
    });
  });
});
