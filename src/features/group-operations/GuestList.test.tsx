// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GuestList } from './GuestList';
import type { Detail, Guest } from './types';

function renderGuestList(props: Parameters<typeof GuestList>[0]) {
  return render(
    <TooltipProvider>
      <GuestList {...props} />
    </TooltipProvider>,
  );
}

vi.mock('./guest-export', () => ({ exportGuestWorkbook: vi.fn() }));
vi.mock('@/lib/xlsx', () => ({ downloadBlob: vi.fn() }));

import { exportGuestWorkbook } from './guest-export';
import { downloadBlob } from '@/lib/xlsx';

function guest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: 1,
    fullName: 'NGUYEN VAN A',
    nationality: 'VN',
    needsVisa: true,
    documentNote: '',
    visaStatus: 'MISSING',
    profile: {},
    ...overrides,
  };
}

function group(guests: Guest[], overrides: Partial<Detail> = {}): Detail {
  return {
    id: 10,
    name: 'Đoàn demo',
    tourId: 1,
    sellerId: 1,
    startDate: '2026-01-01',
    endDate: '2026-01-10',
    isDemo: true,
    quotationId: null,
    status: 'ACTIVE' as Detail['status'],
    completedAt: null,
    cancelledAt: null,
    cancelReason: null,
    canSell: false,
    hasFeedback: false,
    statusHistory: [],
    guests,
    requests: [],
    messages: [],
    ...overrides,
  };
}

const noop = async () => null;

/** A VISA request in progress — this is what unblocks guest editing/deletion (see `blocked` in GuestList). */
function activeVisaRequest(guestIds: number[] = []): Detail['requests'][number] {
  return {
    id: 1,
    kind: 'VISA',
    assignedTo: null,
    status: 'ACCEPTED',
    revision: 1,
    customerConfirmed: false,
    details: {
      title: '',
      deadline: '',
      requirements: '',
      rateId: null,
      guestIds,
      route: '',
      vehicle: '',
      passengerCount: 1,
    },
  };
}

describe('GuestList', () => {
  beforeEach(() => {
    vi.mocked(exportGuestWorkbook).mockReset();
    vi.mocked(downloadBlob).mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows the empty state when the group has no guests', () => {
    renderGuestList({ group: group([]), pending: false, update: noop, remove: noop });
    expect(screen.getByText(/Chưa có khách/)).toBeInTheDocument();
    expect(screen.getByText('Danh sách khách (0)')).toBeInTheDocument();
  });

  it('renders guest rows with nationality, passport, and missing-field badge', () => {
    const g = guest({ evisaMissingFields: ['sex', 'dateOfBirth'] });
    renderGuestList({ group: group([g]), pending: false, update: noop, remove: noop });
    expect(screen.getByText('NGUYEN VAN A')).toBeInTheDocument();
    expect(screen.getByText('Thiếu 2')).toBeInTheDocument();
    expect(screen.getByText(/1 thiếu hồ sơ/)).toBeInTheDocument();
    expect(screen.getByText(/Chưa có hộ chiếu/)).toBeInTheDocument();
  });

  it('shows "Đủ thông tin" when a visa guest has no missing fields', () => {
    const g = guest({ evisaMissingFields: [] });
    render(<GuestList group={group([g])} pending={false} update={noop} remove={noop} />);
    expect(screen.getByText('✓ Đủ thông tin')).toBeInTheDocument();
  });

  it('shows "Không làm visa" for guests who do not need a visa', () => {
    const g = guest({ needsVisa: false });
    render(<GuestList group={group([g])} pending={false} update={noop} remove={noop} />);
    expect(screen.getByText('Không làm visa')).toBeInTheDocument();
  });

  it('hides the filter/search bar when there are 5 or fewer guests', () => {
    render(<GuestList group={group([guest()])} pending={false} update={noop} remove={noop} />);
    expect(screen.queryByRole('group', { name: 'Lọc khách' })).not.toBeInTheDocument();
  });

  it('filters guests by name/passport search text once more than 5 guests exist', async () => {
    const guests = Array.from({ length: 6 }, (_, i) =>
      guest({ id: i + 1, fullName: `KHACH ${i}`, profile: { passportNumber: `P${i}` } }),
    );
    render(<GuestList group={group(guests)} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('Tìm theo tên hoặc số hộ chiếu'), 'KHACH 3');
    expect(screen.getByText('KHACH 3')).toBeInTheDocument();
    expect(screen.queryByText('KHACH 0')).not.toBeInTheDocument();
  });

  it('filters guests to only those missing documents via the "Thiếu hồ sơ" chip', async () => {
    const guests = [
      guest({ id: 1, fullName: 'MISSING ONE', evisaMissingFields: ['sex'] }),
      guest({ id: 2, fullName: 'COMPLETE ONE', evisaMissingFields: [] }),
      ...Array.from({ length: 4 }, (_, i) => guest({ id: i + 3, fullName: `PAD ${i}`, evisaMissingFields: [] })),
    ];
    render(<GuestList group={group(guests)} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thiếu hồ sơ' }));
    expect(screen.getByText('MISSING ONE')).toBeInTheDocument();
    expect(screen.queryByText('COMPLETE ONE')).not.toBeInTheDocument();
  });

  it('shows the "no match" message when a filter/search excludes every guest', async () => {
    const guests = Array.from({ length: 6 }, (_, i) =>
      guest({ id: i + 1, fullName: `KHACH ${i}`, evisaMissingFields: [] }),
    );
    render(<GuestList group={group(guests)} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thiếu hồ sơ' }));
    expect(screen.getByText('Không có khách khớp bộ lọc.')).toBeInTheDocument();
  });

  it('only shows the "Thêm khách" button when a create handler is supplied', () => {
    const { rerender } = render(
      <GuestList group={group([guest()])} pending={false} update={noop} remove={noop} />,
    );
    expect(screen.queryByRole('button', { name: /Thêm khách/ })).not.toBeInTheDocument();
    rerender(
      <GuestList group={group([guest()])} pending={false} create={noop} update={noop} remove={noop} />,
    );
    expect(screen.getByRole('button', { name: /Thêm khách/ })).toBeInTheDocument();
  });

  it('disables add/export actions while pending', () => {
    render(
      <GuestList group={group([guest()])} pending={true} create={noop} update={noop} remove={noop} />,
    );
    expect(screen.getByRole('button', { name: /Thêm khách/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Xuất Excel' })).toBeDisabled();
  });

  it('disables export when there are no guests', () => {
    render(<GuestList group={group([])} pending={false} update={noop} remove={noop} />);
    expect(screen.getByRole('button', { name: 'Xuất Excel' })).toBeDisabled();
  });

  it('exports and downloads the workbook on success', async () => {
    const blob = new Blob(['x']);
    vi.mocked(exportGuestWorkbook).mockResolvedValue(blob);
    render(<GuestList group={group([guest()])} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Xuất Excel' }));
    await screen.findByRole('button', { name: 'Xuất Excel' });
    expect(exportGuestWorkbook).toHaveBeenCalledWith(10, [guest()]);
    expect(downloadBlob).toHaveBeenCalledWith(blob, 'khach-doan-10.xlsx');
  });

  it('shows the export error message when the export rejects', async () => {
    vi.mocked(exportGuestWorkbook).mockRejectedValue(new Error('Lỗi xuất demo'));
    render(<GuestList group={group([guest()])} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Xuất Excel' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi xuất demo');
  });

  it('falls back to a generic export error for a non-Error rejection', async () => {
    vi.mocked(exportGuestWorkbook).mockRejectedValue('nope');
    render(<GuestList group={group([guest()])} pending={false} update={noop} remove={noop} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Xuất Excel' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Không xuất được Excel');
  });

  it('toggles single-guest selection and "select all" through the selection prop', async () => {
    const onChange = vi.fn();
    const guests = [
      guest({ id: 1, fullName: 'A ONE', needsVisa: true }),
      guest({ id: 2, fullName: 'B TWO', needsVisa: true }),
    ];
    render(
      <GuestList
        group={group(guests)}
        pending={false}
        update={noop}
        remove={noop}
        selection={{ ids: [1], onChange }}
      />,
    );
    const user = userEvent.setup();
    const rowCheckbox = screen.getByRole('checkbox', { name: 'Chọn B TWO làm visa' });
    expect(rowCheckbox).not.toBeChecked();
    await user.click(rowCheckbox);
    expect(onChange).toHaveBeenCalledWith([1, 2]);

    const selectAll = screen.getByRole('checkbox', { name: 'Chọn tất cả khách làm visa' });
    expect(selectAll).not.toBeChecked();
    await user.click(selectAll);
    expect(onChange).toHaveBeenLastCalledWith([1, 2]);
  });

  it('unchecking "select all" clears the selection', async () => {
    const onChange = vi.fn();
    const guests = [
      guest({ id: 1, fullName: 'A ONE', needsVisa: true }),
      guest({ id: 2, fullName: 'B TWO', needsVisa: true }),
    ];
    render(
      <GuestList
        group={group(guests)}
        pending={false}
        update={noop}
        remove={noop}
        selection={{ ids: [1, 2], onChange }}
      />,
    );
    const user = userEvent.setup();
    const selectAll = screen.getByRole('checkbox', { name: 'Chọn tất cả khách làm visa' });
    expect(selectAll).toBeChecked();
    await user.click(selectAll);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('disables the per-guest selection checkbox for guests who do not need a visa', () => {
    const g = guest({ needsVisa: false });
    render(
      <GuestList
        group={group([g])}
        pending={false}
        update={noop}
        remove={noop}
        selection={{ ids: [], onChange: vi.fn() }}
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Chọn NGUYEN VAN A làm visa' })).toBeDisabled();
  });

  it('hides the edit button and the row-menu delete item while no VISA request is in progress (blocked)', async () => {
    const g = guest({ fullName: 'BLOCKED GUEST', visaStatus: 'READY' });
    renderGuestList({ group: group([g]), pending: false, update: noop, remove: noop });
    expect(screen.queryByRole('button', { name: /Sửa|Bổ sung/ })).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thao tác với BLOCKED GUEST' }));
    expect(screen.queryByText('Xoá khỏi đoàn')).not.toBeInTheDocument();
  });

  it('opens the delete confirmation from the row menu and calls remove on confirm', async () => {
    const updatedGroup = group([], { requests: [activeVisaRequest()] });
    const remove = vi.fn().mockResolvedValue(updatedGroup);
    const g = guest({ fullName: 'DELETE ME' });
    const detail = group([g], { requests: [activeVisaRequest()] });
    const { rerender } = renderGuestList({ group: detail, pending: false, update: noop, remove });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thao tác với DELETE ME' }));
    await user.click(await screen.findByText('Xoá khỏi đoàn'));
    expect(await screen.findByText('Xoá khách khỏi đoàn?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xoá khách' }));
    expect(remove).toHaveBeenCalledWith(1);
    // Notice only renders once parent updates the `group` prop to match `result.guests`.
    rerender(
      <TooltipProvider>
        <GuestList group={updatedGroup} pending={false} update={noop} remove={remove} />
      </TooltipProvider>,
    );
    expect(await screen.findByText('Đã xoá khách khỏi danh sách.')).toBeInTheDocument();
  });

  it('shows an inline error and keeps the dialog open when remove resolves falsy', async () => {
    const remove = vi.fn().mockResolvedValue(null);
    const g = guest({ fullName: 'DELETE ME' });
    const detail = group([g], { requests: [activeVisaRequest()] });
    renderGuestList({ group: detail, pending: false, update: noop, remove });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thao tác với DELETE ME' }));
    await user.click(await screen.findByText('Xoá khỏi đoàn'));
    await user.click(screen.getByRole('button', { name: 'Xoá khách' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa xoá được');
  });

  it('shows a disabled-reason tooltip hint instead of deleting when the guest is linked to a VISA request', async () => {
    const g = guest({ id: 5, fullName: 'LINKED GUEST', visaStatus: 'READY' });
    const detail = group([g], { requests: [activeVisaRequest([5])] });
    renderGuestList({ group: detail, pending: false, update: noop, remove: noop });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Thao tác với LINKED GUEST' }));
    // Not hidden (editable is true), but disabled with the reason exposed as hidden text for a11y.
    await screen.findByText('Xoá khỏi đoàn');
    expect(
      screen.getByText('— Bỏ chọn và lưu danh sách làm visa trước khi xoá', { exact: false }),
    ).toBeInTheDocument();
  });
});
