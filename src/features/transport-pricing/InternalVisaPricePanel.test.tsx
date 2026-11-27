// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { VisaPrice } from './visa-price.types';

vi.mock('@/lib/http-client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock('@/lib/clock', () => ({ today: () => '2026-11-27' }));
vi.mock('@/features/auth/hooks/use-permissions', () => ({
  usePermissions: vi.fn(),
}));

import { httpClient } from '@/lib/http-client';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { InternalVisaPricePanel } from './InternalVisaPricePanel';

const get = httpClient.get as unknown as ReturnType<typeof vi.fn>;
const post = httpClient.post as unknown as ReturnType<typeof vi.fn>;
const patch = httpClient.patch as unknown as ReturnType<typeof vi.fn>;
const perm = usePermissions as unknown as ReturnType<typeof vi.fn>;

function makeVisa(overrides: Partial<VisaPrice> = {}): VisaPrice {
  return {
    id: 1,
    name: 'Visa Hàn Quốc',
    region: 'Đông Á',
    unitPrice: 1500000,
    currencyCode: 'VND',
    validFrom: '2026-01-01',
    validUntil: null,
    status: 'DRAFT',
    revision: 1,
    createdBy: 1,
    createdByName: 'Lan',
    approvedBy: null,
    approvedByName: '',
    reviewNote: null,
    submittedAt: null,
    reviewedAt: null,
    events: [],
    ...overrides,
  };
}

function asStaffOwner() {
  perm.mockReturnValue({
    user: { id: 1, role: 'staff' },
    can: (p: string) => p === 'price_sheets.edit',
    codes: null,
  });
}

function asManager() {
  perm.mockReturnValue({
    user: { id: 99, role: 'manager' },
    can: (p: string) => p === 'approvals.approve' || p === 'price_sheets.edit',
    codes: null,
  });
}

function renderPanel(section: 'sheets' | 'approvals' | 'catalog' = 'sheets') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <InternalVisaPricePanel section={section} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  asStaffOwner();
});

afterEach(() => {
  cleanup();
});

describe('InternalVisaPricePanel — loading / error / empty', () => {
  it('shows a loading indicator while the list request is pending', () => {
    get.mockReturnValue(new Promise(() => {}));
    renderPanel();
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải giá visa…');
  });

  it('shows the request error message when the list fails', async () => {
    get.mockRejectedValue(new Error('Lỗi kết nối máy chủ'));
    renderPanel();
    expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi kết nối máy chủ');
  });

  it('shows an empty-state message for the sheets section when there is no data', async () => {
    get.mockResolvedValue([]);
    renderPanel('sheets');
    expect(
      await screen.findByText('Chưa có giá visa theo bộ lọc. Nhập giá và gửi quản lý duyệt để đưa vào sử dụng.'),
    ).toBeInTheDocument();
  });

  it('shows an empty-state message for the approvals section', async () => {
    get.mockResolvedValue([]);
    renderPanel('approvals');
    expect(await screen.findByText('Không có giá visa chờ duyệt.')).toBeInTheDocument();
  });
});

describe('InternalVisaPricePanel — list rendering & filters', () => {
  it('renders rows and filters them by the search box', async () => {
    const visa1 = makeVisa({ id: 1, name: 'Visa Hàn Quốc', region: 'Đông Á' });
    const visa2 = makeVisa({ id: 2, name: 'Visa Schengen', region: 'Châu Âu', status: 'APPROVED' });
    get.mockResolvedValue([visa1, visa2]);
    renderPanel('sheets');

    expect(await screen.findByText('Visa Hàn Quốc')).toBeInTheDocument();
    expect(screen.getByText('Visa Schengen')).toBeInTheDocument();

    const search = screen.getByLabelText('Tìm loại visa hoặc khu vực');
    await userEvent.type(search, 'schengen');

    expect(screen.queryByText('Visa Hàn Quốc')).not.toBeInTheDocument();
    expect(screen.getByText('Visa Schengen')).toBeInTheDocument();
  });

  it('filters rows by status for the sheets section', async () => {
    const draft = makeVisa({ id: 1, name: 'Visa Hàn Quốc', status: 'DRAFT' });
    const approved = makeVisa({ id: 2, name: 'Visa Schengen', status: 'APPROVED' });
    get.mockResolvedValue([draft, approved]);
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');

    const statusSelect = screen.getByLabelText('Trạng thái giá visa');
    await userEvent.selectOptions(statusSelect, 'APPROVED');

    expect(screen.queryByText('Visa Hàn Quốc')).not.toBeInTheDocument();
    expect(screen.getByText('Visa Schengen')).toBeInTheDocument();
  });

  it('only shows PENDING rows in the approvals section', async () => {
    const draft = makeVisa({ id: 1, name: 'Visa nháp', status: 'DRAFT' });
    const pending = makeVisa({ id: 2, name: 'Visa chờ duyệt', status: 'PENDING' });
    get.mockResolvedValue([draft, pending]);
    renderPanel('approvals');

    expect(await screen.findByText('Visa chờ duyệt')).toBeInTheDocument();
    expect(screen.queryByText('Visa nháp')).not.toBeInTheDocument();
  });

  it('only shows APPROVED rows valid on the selected date in the catalog section', async () => {
    const approvedValid = makeVisa({
      id: 1,
      name: 'Visa còn hiệu lực',
      status: 'APPROVED',
      validFrom: '2026-01-01',
      validUntil: '2027-01-01',
    });
    const approvedExpired = makeVisa({
      id: 2,
      name: 'Visa hết hiệu lực',
      status: 'APPROVED',
      validFrom: '2020-01-01',
      validUntil: '2021-01-01',
    });
    get.mockResolvedValue([approvedValid, approvedExpired]);
    renderPanel('catalog');

    expect(await screen.findByText('Visa còn hiệu lực')).toBeInTheDocument();
    expect(screen.queryByText('Visa hết hiệu lực')).not.toBeInTheDocument();
  });

  it('re-filters the catalog section when the usage date changes', async () => {
    const approved = makeVisa({
      id: 1,
      name: 'Visa mùa đông',
      status: 'APPROVED',
      validFrom: '2026-01-01',
      validUntil: '2026-12-31',
    });
    get.mockResolvedValue([approved]);
    renderPanel('catalog');
    expect(await screen.findByText('Visa mùa đông')).toBeInTheDocument();

    const dateInput = screen.getByLabelText('Ngày dùng');
    fireEvent.change(dateInput, { target: { value: '2027-01-15' } });

    await waitFor(() => expect(screen.queryByText('Visa mùa đông')).not.toBeInTheDocument());
  });
});

describe('InternalVisaPricePanel — detail panel', () => {
  it('opens the detail panel with data fetched by id', async () => {
    const visa = makeVisa({
      id: 1,
      name: 'Visa Hàn Quốc',
      events: [{ id: 1, actorName: 'Lan', event: 'CREATED', note: 'Tạo nháp đầu tiên', createdAt: '2026-01-01T00:00:00Z' }],
    });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([visa]);
      if (path === '/internal-visa-rates/1') return Promise.resolve(visa);
      return Promise.reject(new Error(`unexpected path ${path}`));
    });
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');

    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));

    expect(await screen.findByRole('heading', { name: /Visa Hàn Quốc · Nháp/ })).toBeInTheDocument();
    expect(screen.getByText('Tạo nháp đầu tiên')).toBeInTheDocument();
    expect(screen.getByText(/Người nhập: Lan/)).toBeInTheDocument();
  });

  it('closes the detail panel when "Đóng chi tiết" is clicked', async () => {
    const visa = makeVisa({ id: 1, name: 'Visa Hàn Quốc' });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([visa]);
      if (path === '/internal-visa-rates/1') return Promise.resolve(visa);
      return Promise.reject(new Error('unexpected'));
    });
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');
    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));
    await screen.findByRole('heading', { name: /Visa Hàn Quốc/ });

    await userEvent.click(screen.getByRole('button', { name: 'Đóng chi tiết' }));

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: /Visa Hàn Quốc/ })).not.toBeInTheDocument(),
    );
  });

  it('shows the detail request error', async () => {
    const visa = makeVisa({ id: 1, name: 'Visa Hàn Quốc' });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([visa]);
      return Promise.reject(new Error('Không tải được chi tiết'));
    });
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');
    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được chi tiết');
  });
});

describe('InternalVisaPricePanel — creating a draft', () => {
  it('lets an editable user create a new visa price and shows a success message', async () => {
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([]);
      return Promise.reject(new Error('unexpected'));
    });
    const created = makeVisa({ id: 7, name: 'Visa mới' });
    post.mockResolvedValue(created);
    renderPanel('sheets');
    await screen.findByText('Chưa có giá visa theo bộ lọc. Nhập giá và gửi quản lý duyệt để đưa vào sử dụng.');

    await userEvent.click(screen.getByRole('button', { name: 'Thêm giá visa' }));
    const form = await screen.findByRole('form', { name: 'Nhập giá visa' });
    await userEvent.type(within(form).getByLabelText('Tên dịch vụ / loại visa'), 'Visa mới');
    await userEvent.type(within(form).getByLabelText('Khu vực áp dụng'), 'Đông Nam Á');
    const priceInput = within(form).getByLabelText('Giá bán / người');
    await userEvent.clear(priceInput);
    await userEvent.type(priceInput, '900000');

    await userEvent.click(within(form).getByRole('button', { name: 'Lưu nháp' }));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith(
      '/internal-visa-rates',
      expect.objectContaining({ name: 'Visa mới', region: 'Đông Nam Á', unitPrice: 900000 }),
    );
    expect(await screen.findByText('Đã lưu nháp, chưa đưa giá vào sử dụng')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Nhập giá visa' })).not.toBeInTheDocument();
  });

  it('does not show the "Thêm giá visa" button when the user cannot edit price sheets', async () => {
    perm.mockReturnValue({ user: { id: 1, role: 'staff' }, can: () => false, codes: null });
    get.mockResolvedValue([]);
    renderPanel('sheets');
    await screen.findByText('Chưa có giá visa theo bộ lọc. Nhập giá và gửi quản lý duyệt để đưa vào sử dụng.');
    expect(screen.queryByRole('button', { name: 'Thêm giá visa' })).not.toBeInTheDocument();
  });

  it('shows the save error message when creation fails', async () => {
    get.mockResolvedValue([]);
    post.mockRejectedValue(new Error('Trùng tên dịch vụ'));
    renderPanel('sheets');
    await screen.findByText('Chưa có giá visa theo bộ lọc. Nhập giá và gửi quản lý duyệt để đưa vào sử dụng.');

    await userEvent.click(screen.getByRole('button', { name: 'Thêm giá visa' }));
    const form = await screen.findByRole('form', { name: 'Nhập giá visa' });
    await userEvent.type(within(form).getByLabelText('Tên dịch vụ / loại visa'), 'Visa mới');
    await userEvent.type(within(form).getByLabelText('Khu vực áp dụng'), 'Đông Nam Á');

    await userEvent.click(within(form).getByRole('button', { name: 'Lưu nháp' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Trùng tên dịch vụ');
    expect(screen.getByRole('form', { name: 'Nhập giá visa' })).toBeInTheDocument();
  });
});

describe('InternalVisaPricePanel — editing & review actions', () => {
  it('lets the owner edit their own draft and save a patch', async () => {
    const draft = makeVisa({ id: 1, name: 'Visa Hàn Quốc', status: 'DRAFT', createdBy: 1, revision: 3 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([draft]);
      if (path === '/internal-visa-rates/1') return Promise.resolve(draft);
      return Promise.reject(new Error('unexpected'));
    });
    patch.mockResolvedValue({ ...draft, unitPrice: 2000000 });
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');
    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));
    await screen.findByRole('heading', { name: /Visa Hàn Quốc/ });

    await userEvent.click(screen.getByRole('button', { name: 'Sửa giá' }));
    const form = await screen.findByRole('form', { name: 'Nhập giá visa' });
    const priceInput = within(form).getByLabelText('Giá bán / người');
    expect(priceInput).toHaveValue(1500000);
    await userEvent.clear(priceInput);
    await userEvent.type(priceInput, '2000000');

    await userEvent.click(within(form).getByRole('button', { name: 'Lưu nháp' }));

    await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
    expect(patch).toHaveBeenCalledWith(
      '/internal-visa-rates/1',
      expect.objectContaining({ revision: 3, input: expect.objectContaining({ unitPrice: 2000000 }) }),
    );
    expect(await screen.findByText('Đã lưu nháp, chưa đưa giá vào sử dụng')).toBeInTheDocument();
  });

  it('disables the submit-for-review button until a note is entered, then submits', async () => {
    const draft = makeVisa({ id: 1, name: 'Visa Hàn Quốc', status: 'DRAFT', createdBy: 1, revision: 1 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([draft]);
      if (path === '/internal-visa-rates/1') return Promise.resolve(draft);
      return Promise.reject(new Error('unexpected'));
    });
    post.mockResolvedValue({ ...draft, status: 'PENDING' });
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');
    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));
    await screen.findByRole('heading', { name: /Visa Hàn Quốc/ });

    const submitBtn = screen.getByRole('button', { name: 'Gửi quản lý duyệt' });
    expect(submitBtn).toBeDisabled();

    const note = screen.getByLabelText(/Căn cứ gửi duyệt/);
    await userEvent.type(note, 'Đã kiểm tra giá với NCC');
    expect(submitBtn).toBeEnabled();

    await userEvent.click(submitBtn);

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith('/internal-visa-rates/1/review', {
      action: 'SUBMIT',
      revision: 1,
      note: 'Đã kiểm tra giá với NCC',
    });
    expect(await screen.findByText('Đã gửi quản lý duyệt')).toBeInTheDocument();
  });

  it('lets a manager approve another user\'s pending price', async () => {
    const pending = makeVisa({ id: 2, name: 'Visa chờ duyệt', status: 'PENDING', createdBy: 1, revision: 1 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([pending]);
      if (path === '/internal-visa-rates/2') return Promise.resolve(pending);
      return Promise.reject(new Error('unexpected'));
    });
    post.mockResolvedValue({ ...pending, status: 'APPROVED' });
    asManager();
    renderPanel('approvals');
    await screen.findByText('Visa chờ duyệt');
    await userEvent.click(screen.getByRole('button', { name: 'Mở duyệt' }));
    await screen.findByRole('heading', { name: /Visa chờ duyệt/ });

    const note = screen.getByLabelText(/Căn cứ gửi duyệt/);
    await userEvent.type(note, 'Giá hợp lý, duyệt');
    await userEvent.click(screen.getByRole('button', { name: 'Duyệt giá visa' }));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith('/internal-visa-rates/2/review', {
      action: 'APPROVE',
      revision: 1,
      note: 'Giá hợp lý, duyệt',
    });
    expect(await screen.findByText('Đã duyệt giá visa — có thể sử dụng')).toBeInTheDocument();
  });

  it('lets a manager return a pending price with a reason', async () => {
    const pending = makeVisa({ id: 2, name: 'Visa chờ duyệt', status: 'PENDING', createdBy: 1, revision: 1 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([pending]);
      if (path === '/internal-visa-rates/2') return Promise.resolve(pending);
      return Promise.reject(new Error('unexpected'));
    });
    post.mockResolvedValue({ ...pending, status: 'RETURNED' });
    asManager();
    renderPanel('approvals');
    await screen.findByText('Visa chờ duyệt');
    await userEvent.click(screen.getByRole('button', { name: 'Mở duyệt' }));
    await screen.findByRole('heading', { name: /Visa chờ duyệt/ });

    const note = screen.getByLabelText(/Căn cứ gửi duyệt/);
    await userEvent.type(note, 'Thiếu chứng từ, trả lại');
    await userEvent.click(screen.getByRole('button', { name: 'Trả lại' }));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith('/internal-visa-rates/2/review', {
      action: 'RETURN',
      revision: 1,
      note: 'Thiếu chứng từ, trả lại',
    });
    expect(await screen.findByText('Đã trả lại để nhân viên bổ sung')).toBeInTheDocument();
  });

  it('does not let a manager act on their own submitted price (no review controls)', async () => {
    const own = makeVisa({ id: 3, name: 'Visa của quản lý', status: 'PENDING', createdBy: 99, revision: 1 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([own]);
      if (path === '/internal-visa-rates/3') return Promise.resolve(own);
      return Promise.reject(new Error('unexpected'));
    });
    asManager();
    renderPanel('approvals');
    await screen.findByText('Visa của quản lý');
    await userEvent.click(screen.getByRole('button', { name: 'Mở duyệt' }));
    await screen.findByRole('heading', { name: /Visa của quản lý/ });

    expect(screen.queryByRole('button', { name: 'Duyệt giá visa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Trả lại' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Căn cứ gửi duyệt/)).not.toBeInTheDocument();
  });

  it('shows a save error message when the review action fails', async () => {
    const draft = makeVisa({ id: 1, name: 'Visa Hàn Quốc', status: 'DRAFT', createdBy: 1, revision: 1 });
    get.mockImplementation((path: string) => {
      if (path === '/internal-visa-rates') return Promise.resolve([draft]);
      if (path === '/internal-visa-rates/1') return Promise.resolve(draft);
      return Promise.reject(new Error('unexpected'));
    });
    post.mockRejectedValue(new Error('Không gửi được, thử lại'));
    renderPanel('sheets');
    await screen.findByText('Visa Hàn Quốc');
    await userEvent.click(screen.getByRole('button', { name: 'Chi tiết / lịch sử' }));
    await screen.findByRole('heading', { name: /Visa Hàn Quốc/ });

    const note = screen.getByLabelText(/Căn cứ gửi duyệt/);
    await userEvent.type(note, 'Gửi duyệt');
    await userEvent.click(screen.getByRole('button', { name: 'Gửi quản lý duyệt' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Không gửi được, thử lại');
  });
});
