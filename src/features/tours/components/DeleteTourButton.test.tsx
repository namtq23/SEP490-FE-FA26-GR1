// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';
import { isTourOwner } from '../utils/ownership';

const navigate = vi.fn();
vi.mock('react-router', () => ({
  useNavigate: () => navigate,
}));

vi.mock('../services/tours.api', () => ({
  toursService: {
    remove: vi.fn(),
  },
}));

import { toursService } from '../services/tours.api';
import { DeleteTourButton } from './DeleteTourButton';

function renderButton() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <DeleteTourButton tourId={88} tourName="Tour Phú Quốc" redirectTo="/tours" />
    </QueryClientProvider>,
  );
}

describe('DeleteTourButton (#34)', () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('chỉ người tạo mới có quyền xoá tour (isTourOwner)', () => {
    expect(isTourOwner({ createdBy: 10 }, '10')).toBe(true);
    expect(isTourOwner({ createdBy: 10 }, '99')).toBe(false);
    expect(isTourOwner({ createdBy: 10 }, undefined)).toBe(false);
  });

  it('mở hộp xác nhận, gọi toursService.remove và chuyển trang khi thành công', async () => {
    const user = userEvent.setup();
    vi.mocked(toursService.remove).mockResolvedValue(undefined);
    renderButton();

    await user.click(screen.getByRole('button', { name: 'Xoá chương trình Tour Phú Quốc' }));
    expect(screen.getByText('Xoá chương trình "Tour Phú Quốc"?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xoá chương trình' }));
    await waitFor(() => expect(toursService.remove).toHaveBeenCalledWith('88'));
    expect(navigate).toHaveBeenCalledWith('/tours');
  });

  it('hiển thị lỗi 409 ngay trong hộp xác nhận khi tour đã dùng tạo báo giá', async () => {
    const user = userEvent.setup();
    vi.mocked(toursService.remove).mockRejectedValue(
      new Error('Tour đã dùng để tạo báo giá nên không thể xoá.'),
    );
    renderButton();

    await user.click(screen.getByRole('button', { name: 'Xoá chương trình Tour Phú Quốc' }));
    await user.click(screen.getByRole('button', { name: 'Xoá chương trình' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tour đã dùng để tạo báo giá nên không thể xoá.',
    );
    expect(navigate).not.toHaveBeenCalled();
  });
});
