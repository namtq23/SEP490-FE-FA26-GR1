import { describe, expect, it } from 'vitest';
import { isTourOwner } from './ownership';

describe('isTourOwner', () => {
  it('matches the numeric creator id against the session id string', () => {
    expect(isTourOwner({ createdBy: 2 }, '2')).toBe(true);
  });
  it('rejects another seller or a missing session', () => {
    expect(isTourOwner({ createdBy: 2 }, '1')).toBe(false);
    expect(isTourOwner({ createdBy: 2 }, undefined)).toBe(false);
  });
});
