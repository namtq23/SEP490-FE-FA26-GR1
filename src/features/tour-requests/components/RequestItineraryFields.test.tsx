// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyRow, fromRows } from '../utils/request-itinerary';
import { RequestItineraryFields } from './RequestItineraryFields';

describe('RequestItineraryFields province', () => {
  afterEach(cleanup);
  it('lets Sale pick each day’s province from the request’s provinces, and saves it', () => {
    const onChange = vi.fn();
    const rows = [{ ...emptyRow(), title: 'Hà Nội – Hạ Long' }];
    render(<RequestItineraryFields rows={rows} provinces={['Hà Nội', 'Quảng Ninh']} onChange={onChange} />);
    const select = screen.getByRole('combobox', { name: 'Tỉnh/thành ngày 1' }) as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent)).toEqual(['— Tỉnh/thành —', 'Hà Nội', 'Quảng Ninh']);
    fireEvent.change(select, { target: { value: 'Quảng Ninh' } });
    const next = onChange.mock.calls[0]![0];
    expect(next[0].province).toBe('Quảng Ninh');
    expect(fromRows(next)[0]!.province).toBe('Quảng Ninh');
  });
  it('keeps a province the assistant read even when it is not one of the request’s provinces', () => {
    const rows = [{ ...emptyRow(), title: 'Ninh Bình', province: 'Ninh Bình' }];
    render(<RequestItineraryFields rows={rows} provinces={['Hà Nội']} onChange={() => {}} />);
    const select = screen.getByRole('combobox', { name: 'Tỉnh/thành ngày 1' }) as HTMLSelectElement;
    expect(select.value).toBe('Ninh Bình');
  });
});
