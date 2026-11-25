import { useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { GuestEditor } from './GuestEditor';
import type { Detail, Guest } from './types';
import s from './operations-styles';

export type GuestSheetState = { mode: 'add' } | { mode: 'edit' | 'view'; guest: Guest } | null;

/**
 * Ngăn phải để thêm / sửa / xem hồ sơ khách, thay cho form mở ngay dưới bảng (đẩy trang dài thêm ~70 ô).
 * Thêm khách: lưu xong giữ ngăn mở với form trống để nhập tiếp người sau.
 */
export function GuestSheet({
  state,
  group,
  pending,
  create,
  update,
  onClose,
  onSaved,
}: {
  state: GuestSheetState;
  group: Detail;
  pending: boolean;
  create: (input: object) => Promise<unknown>;
  update: (id: number, input: object) => Promise<unknown>;
  onClose: () => void;
  onSaved: (message: string, result: unknown) => void;
}) {
  const [round, setRound] = useState(0);
  const [added, setAdded] = useState('');
  const guest = state && state.mode !== 'add' ? state.guest : undefined;
  const title =
    state?.mode === 'add'
      ? 'Thêm khách vào đoàn'
      : state?.mode === 'view'
        ? `Hồ sơ · ${guest?.fullName}`
        : `Sửa hồ sơ · ${guest?.fullName}`;
  return (
    <Sheet
      open={!!state}
      onOpenChange={(open) => {
        if (open) return;
        setAdded('');
        onClose();
      }}
    >
      <SheetContent side="right" size="drawer" className="gap-0 p-0 sm:max-w-[960px]">
        <SheetHeader className="gap-1 border-b border-rule px-6 py-4 pr-12">
          <SheetTitle className="font-serif text-section text-ink">{title}</SheetTitle>
          <SheetDescription className="text-caption text-ink-3">
            {group.name} · {group.startDate} → {group.endDate}
          </SheetDescription>
        </SheetHeader>
        {/* CSS của trang chỉ áp dụng trong .bbk-group-page; Sheet render qua portal nên bọc lại. */}
        <div className={`${s.page} m-0! min-h-0 max-w-none! flex-1 overflow-y-auto p-6!`}>
          {added && (
            <p role="status" className={s.notice}>
              {added}
            </p>
          )}
          {state && (
            <GuestEditor
              key={state.mode === 'add' ? `add:${round}` : `${state.mode}:${state.guest.id}`}
              group={group}
              guest={guest}
              pending={pending}
              readOnly={state.mode === 'view'}
              save={(input) => (guest ? update(guest.id, input) : create(input))}
              onSaved={(result) => {
                if (state.mode === 'add') {
                  setAdded('Đã thêm khách. Nhập khách tiếp theo hoặc đóng ngăn này.');
                  setRound((r) => r + 1);
                  onSaved('Đã thêm khách.', result);
                } else {
                  onSaved('Đã lưu hồ sơ e-visa.', result);
                  onClose();
                }
              }}
              onCancel={onClose}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
