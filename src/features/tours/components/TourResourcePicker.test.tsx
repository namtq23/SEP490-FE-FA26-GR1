// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

vi.mock('../services/tour-resources.api', () => ({
  tourResourcesService: {
    suppliers: vi.fn(),
    resources: vi.fn(),
  },
}));

import { tourResourcesService } from '../services/tour-resources.api';
import { TourResourcePicker } from './TourResourcePicker';

function supplier(id: number, name: string, category: 'ACCOMMODATION' | 'TRANSPORT' = 'ACCOMMODATION') {
  return {
    id,
    code: `S${id}`,
    name,
    serviceCategory: category,
    address: null,
    countryCode: null,
    chineseName: null,
    administrativeAreaId: null,
    administrativeAreaName: null,
  };
}

function renderPicker(props: Partial<Parameters<typeof TourResourcePicker>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const add = vi.fn();
  const close = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <TourResourcePicker dayNumber={1} close={close} add={add} capacity={2} {...props} />
    </QueryClientProvider>,
  );
  return { add, close };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(tourResourcesService.suppliers).mockResolvedValue([
    supplier(1, 'Furama Resort'),
    supplier(2, 'Novotel'),
  ]);
  vi.mocked(tourResourcesService.resources).mockResolvedValue({
    supplier: { id: 1, name: 'Furama Resort', serviceCategory: 'ACCOMMODATION' },
    resources: [
      { id: 10, name: 'Deluxe' },
      { id: 11, name: 'Suite' },
    ],
    vehicleTypes: [],
  });
});
afterEach(cleanup);

describe('TourResourcePicker', () => {
  it('shows supplier suggestions once the suppliers query resolves', async () => {
    renderPicker();
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    expect(await screen.findByRole('option', { name: /Furama Resort/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Novotel/ })).toBeInTheDocument();
  });

  it('loads and lists a supplier resources after picking it from suggestions', async () => {
    renderPicker();
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole('option', { name: /Furama Resort/ }));
    expect(tourResourcesService.resources).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Deluxe')).toBeInTheDocument();
    expect(screen.getByText('Suite')).toBeInTheDocument();
  });

  it('filters supplier suggestions by typed text', async () => {
    renderPicker();
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.type(input, 'novo');
    expect(await screen.findByRole('option', { name: /Novotel/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Furama/ })).not.toBeInTheDocument();
  });

  it('disables "Thêm" until at least one resource is checked, then calls add() with the right payload', async () => {
    const { add } = renderPicker();
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole('option', { name: /Furama Resort/ }));
    const addButton = await screen.findByRole('button', { name: /Thêm vào ngày 1/ });
    expect(addButton).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Deluxe'));
    expect(addButton).toBeEnabled();
    await userEvent.click(addButton);
    expect(add).toHaveBeenCalledWith([
      {
        description: 'Deluxe',
        serviceCategory: 'ACCOMMODATION',
        quantity: null,
        unit: 'ROOM',
        resource: { category: 'ACCOMMODATION', id: 10 },
      },
    ]);
  });

  it('disables "Thêm" when the number of checked resources exceeds capacity', async () => {
    renderPicker({ capacity: 1 });
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole('option', { name: /Furama Resort/ }));
    await userEvent.click(await screen.findByLabelText('Deluxe'));
    await userEvent.click(screen.getByLabelText('Suite'));
    const addButton = screen.getByRole('button', { name: /Thêm vào ngày 1/ });
    expect(addButton).toBeDisabled();
  });

  it('single mode uses radio inputs (only one resource selectable) and a different button label', async () => {
    renderPicker({ single: true, capacity: 1 });
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole('option', { name: /Furama Resort/ }));
    const deluxe = await screen.findByLabelText('Deluxe');
    expect(deluxe).toHaveAttribute('type', 'radio');
    expect(screen.getByRole('button', { name: 'Dùng dịch vụ đã chọn' })).toBeInTheDocument();
  });

  it('shows a vehicle type selector only for TRANSPORT suppliers', async () => {
    vi.mocked(tourResourcesService.suppliers).mockResolvedValue([supplier(3, 'Xe Mai Linh', 'TRANSPORT')]);
    vi.mocked(tourResourcesService.resources).mockResolvedValue({
      supplier: { id: 3, name: 'Xe Mai Linh', serviceCategory: 'TRANSPORT' },
      resources: [{ id: 20, name: 'Tuyến A' }],
      vehicleTypes: [{ id: 1, name: '16 chỗ', seatCapacity: 16 }],
    });
    renderPicker();
    const input = screen.getByLabelText('Tìm NCC cho lịch trình');
    await userEvent.click(input);
    await userEvent.click(await screen.findByRole('option', { name: /Xe Mai Linh/ }));
    expect(await screen.findByLabelText('Loại xe sử dụng')).toBeInTheDocument();
  });

  it('calls close() when the sheet is dismissed', async () => {
    const { close } = renderPicker();
    await userEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
    expect(close).toHaveBeenCalled();
  });
});
