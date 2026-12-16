// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProvincePicker } from './ProvincePicker';

const options = [
  { id: 1, name: 'Thành phố Hà Nội' },
  { id: 2, name: 'Quảng Ninh' },
  { id: 3, name: 'Ninh Bình' },
  { id: 4, name: 'Đà Nẵng' },
];

function Harness({ initial = [] as number[] }) {
  const [ids, setIds] = useState(initial);
  return (
    <>
      <ProvincePicker
        options={options}
        value={ids}
        onChange={setIds}
        nameOf={(id) => options.find((o) => o.id === id)?.name ?? `#${id}`}
      />
      <output data-testid="ids">{ids.join(',')}</output>
    </>
  );
}

const box = () => screen.getByRole('combobox', { name: 'Thêm tỉnh/thành' });
const ids = () => screen.getByTestId('ids').textContent;

describe('ProvincePicker', () => {
  afterEach(cleanup);
  it('filters as you type and adds the highlighted province with Enter', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(box(), 'ninh');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Ninh Bình', 'Quảng Ninh']);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(ids()).toBe('2');
    expect((box() as HTMLInputElement).value).toBe('');
  });

  it('adds by clicking an option and hides already chosen provinces', async () => {
    const user = userEvent.setup();
    render(<Harness initial={[2]} />);
    await user.click(box());
    expect(screen.queryByRole('option', { name: 'Quảng Ninh' })).toBeNull();
    await user.click(screen.getByRole('option', { name: 'Đà Nẵng' }));
    expect(ids()).toBe('2,4');
  });

  it('adds a province typed in full when leaving the field', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(box(), 'da nang');
    await user.tab();
    expect(ids()).toBe('4');
  });

  it('shows an error for an unknown province and for a duplicate', async () => {
    const user = userEvent.setup();
    render(<Harness initial={[2]} />);
    await user.type(box(), 'Bangkok{Enter}');
    expect(screen.getByRole('alert').textContent).toContain('Không có tỉnh/thành “Bangkok”');
    expect(ids()).toBe('2');
    await user.clear(box());
    await user.type(box(), 'Quảng Ninh{Enter}');
    expect(screen.getByRole('alert').textContent).toContain('đã có trong danh sách');
  });

  it('removes the last chip with Backspace on an empty field', async () => {
    const user = userEvent.setup();
    render(<Harness initial={[1, 3]} />);
    await user.click(box());
    await user.keyboard('{Backspace}');
    expect(ids()).toBe('1');
  });
});
