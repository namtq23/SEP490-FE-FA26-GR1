// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PricePreviewRow } from '../services/tour-quotation.api';
import { suggestRows, type QuantityRows, type QuoteService } from '../utils/quote-rows';
import { TourQuoteQuantities } from './TourQuoteQuantities';

vi.mock('./QuotePriceChooser', () => ({
  QuotePriceChooser: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

const services: QuoteService[] = [
  {
    id: 101,
    day: 1,
    itemOrder: 1,
    serviceCategory: 'ACCOMMODATION',
    description: 'Khách sạn 4*',
    unit: 'ROOM',
    quantity: 1,
    meals: [],
    roomTypeId: 10,
    vehicleRouteId: null,
    vehicleTypeId: null,
    visaServiceId: null,
    menuPackageId: null,
    ticketTypeId: null,
    servicePriceId: null,
  },
  {
    id: 102,
    day: 1,
    itemOrder: 2,
    serviceCategory: 'DINING',
    description: 'Ăn trưa Set 10',
    unit: 'PAX',
    quantity: 1,
    meals: [],
    roomTypeId: null,
    vehicleRouteId: null,
    vehicleTypeId: null,
    visaServiceId: null,
    menuPackageId: 20,
    ticketTypeId: null,
    servicePriceId: null,
  },
];

function Harness({
  guests,
  previewRows,
}: {
  guests: number;
  previewRows?: PricePreviewRow[];
}) {
  const [rows, setRows] = useState<QuantityRows>(() =>
    suggestRows(services, 21, {}, true, new Map()),
  );
  return (
    <TourQuoteQuantities
      services={services}
      rows={rows}
      setRows={setRows}
      guests={guests}
      suggestions={new Map()}
      errors={{}}
      preview={previewRows ? { rows: previewRows, loading: false, error: null } : null}
      pricing={{ startDate: '2026-12-31', segmentId: 1 }}
    />
  );
}

const renderWithClient = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
};

describe('TourQuoteQuantities (#34)', () => {
  afterEach(cleanup);
  it('gợi ý số lượng theo số khách và giữ ô đã sửa tay khi bấm Điền theo đoàn', async () => {
    const user = userEvent.setup();
    renderWithClient(<Harness guests={26} />);

    // Ban đầu khởi tạo theo 21 khách: phòng = 11, suất ăn = 21.
    const roomQty = screen.getByLabelText('Số lượng Khách sạn 4*') as HTMLInputElement;
    const mealQty = screen.getByLabelText('Số lượng Ăn trưa Set 10') as HTMLInputElement;
    expect(roomQty.value).toBe('11');
    expect(mealQty.value).toBe('21');

    // Sửa tay số lượng suất ăn thành 30 → đánh dấu Đã sửa tay.
    await user.clear(mealQty);
    await user.type(mealQty, '30');
    expect(screen.getByText(/Đã sửa tay \(gợi ý: 26\)/)).toBeInTheDocument();

    // Bấm Điền theo đoàn (tính lại cho 26 khách): ô chưa sửa cập nhật (11 → 13), ô sửa tay giữ nguyên (30).
    await user.click(screen.getByRole('button', { name: /Điền theo đoàn/ }));
    expect(roomQty.value).toBe('13');
    expect(mealQty.value).toBe('30');
  });

  it('hiển thị cột giá xem trước (PRICED và NO_LINK)', () => {
    renderWithClient(
      <Harness
        guests={21}
        previewRows={[
          {
            tourItemId: 101,
            dayNumber: 1,
            date: '2026-12-31',
            status: 'PRICED',
            price: {
              id: 9,
              netPrice: 118,
              currencyCode: 'USD',
              pricingUnit: 'ROOM',
              supplierName: 'Wyndham Grand',
            },
            suggestion: null,
          },
          {
            tourItemId: 102,
            dayNumber: 1,
            date: '2026-12-31',
            status: 'NO_LINK',
            price: null,
            suggestion: null,
          },
        ]}
      />,
    );

    expect(screen.getByText(/118 USD\/phòng\/đêm/)).toBeInTheDocument();
    expect(screen.getByText('Wyndham Grand')).toBeInTheDocument();
    expect(screen.getByText(/Chưa liên kết NCC/)).toBeInTheDocument();
  });
});
