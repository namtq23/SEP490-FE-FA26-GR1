// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import { toPriceCellPatchBody } from '../../services/price-sheet.mapper';
import { VehicleTypeField } from './VehicleTypeField';

const item = { id: '110', name: 'Hạ Long – Hà Nội' } as ServiceItem;
const types = [
  { id: 5, name: 'Xe 29 chỗ', seatCapacity: 29 },
  { id: 7, name: 'Xe 45 chỗ', seatCapacity: 45 },
];

describe('VehicleTypeField', () => {
  afterEach(cleanup);
  it('lets the price editor pick the route’s vehicle type', () => {
    const onChange = vi.fn();
    render(<VehicleTypeField item={item} types={types} value={null} onChange={onChange} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Loại xe Hạ Long – Hà Nội' }), {
      target: { value: '7' },
    });
    expect(onChange).toHaveBeenCalledWith(7);
  });
  it('shows a warning when read-only and no type is set', () => {
    render(<VehicleTypeField item={item} types={types} value={null} />);
    expect(screen.getByText('Chưa chọn loại xe')).toBeTruthy();
  });
  it('sends the vehicle type with the cell patch', () => {
    expect(toPriceCellPatchBody({ serviceItemId: '110', segmentId: '25', vehicleTypeId: 7 })).toMatchObject({
      serviceItemId: 110,
      marketSegmentId: 25,
      vehicleTypeId: 7,
    });
  });
});
