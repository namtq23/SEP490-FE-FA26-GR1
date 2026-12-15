// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TourItemInput } from '../services/tours.types';
import { TourItemEditor } from './TourItemEditor';

const item = (over: Partial<TourItemInput> = {}): TourItemInput => ({
  id: 1,
  serviceCategory: 'ACCOMMODATION',
  description: 'Khách sạn A',
  unit: 'ROOM',
  quantity: 1,
  ...over,
});

describe('TourItemEditor (#34)', () => {
  afterEach(cleanup);
  it('đổi loại dịch vụ → tự đổi đơn vị tương ứng', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TourItemEditor items={[item()]} onChange={onChange} disabled={false} />);

    const catSelect = screen.getByLabelText('Loại dịch vụ 1');
    await user.selectOptions(catSelect, 'DINING');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0][0]).toMatchObject({
      serviceCategory: 'DINING',
      unit: 'PAX',
    });
  });

  it('hiển thị lỗi validation theo từng dòng và đánh dấu aria-invalid', () => {
    render(
      <TourItemEditor
        items={[item({ description: '', unit: null })]}
        onChange={vi.fn()}
        disabled={false}
        errors={[{ description: 'Nhập tên địa điểm / dịch vụ.', unit: 'Chọn đơn vị.' }]}
      />,
    );

    expect(screen.getByLabelText('Dịch vụ 1')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Đơn vị dịch vụ 1')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Nhập tên địa điểm / dịch vụ.')).toBeInTheDocument();
    expect(screen.getByText('Chọn đơn vị.')).toBeInTheDocument();
  });

  it('kéo thả bằng bàn phím (ArrowDown / ArrowUp) trên tay nắm đổi thứ tự dòng', () => {
    const onChange = vi.fn();
    const items = [
      item({ id: 1, description: 'Dòng 1' }),
      item({ id: 2, description: 'Dòng 2' }),
    ];
    render(<TourItemEditor items={items} onChange={onChange} disabled={false} />);

    const handle1 = screen.getByLabelText(/Kéo để đổi thứ tự dịch vụ 1/);
    fireEvent.keyDown(handle1, { key: 'ArrowDown' });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].map((x: TourItemInput) => x.description)).toEqual(['Dòng 2', 'Dòng 1']);
  });
});
