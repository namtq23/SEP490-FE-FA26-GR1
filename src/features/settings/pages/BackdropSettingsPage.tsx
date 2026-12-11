import { Check } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { BACKDROPS, setBackdrop, useBackdrop } from '@/lib/backdrop';
import { cn } from '@/lib/utils';
import { SettingsTabs } from '../components/SettingsTabs';

/**
 * Cấu hình › Hình nền (mọi vai trò): chọn hình nền khung app sau sidebar và tấm nội dung. Mặc định là nền
 * chấm. Lựa chọn lưu ở trình duyệt này và áp dụng ngay, đồng bộ giữa các tab.
 */
export function BackdropSettingsPage() {
  const current = useBackdrop();

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description="Hình nền phía sau sidebar và nội dung · lưu trên trình duyệt này"
      />
      <SettingsTabs />
      <fieldset>
        <legend className="sr-only">Hình nền</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {BACKDROPS.map((b) => {
            const selected = b.id === current.id;
            return (
              <label
                key={b.id}
                className={cn(
                  'group/bg flex cursor-pointer flex-col gap-2 rounded-lg border bg-sheet p-2 transition-colors hover:border-rule-strong',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                  selected && 'border-primary hover:border-primary',
                )}
              >
                <input
                  type="radio"
                  name="backdrop"
                  value={b.id}
                  checked={selected}
                  onChange={() => setBackdrop(b.id)}
                  className="sr-only"
                />
                <span className="relative block aspect-video overflow-hidden rounded-md border">
                  {b.src ? (
                    <img src={b.src} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    <span className="block size-full app-dots" />
                  )}
                  {selected && (
                    <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-on-primary shadow-card">
                      <Check aria-hidden className="size-4" strokeWidth={2.5} />
                    </span>
                  )}
                </span>
                <span className={cn('px-1 text-body text-ink-2', selected && 'font-semibold text-ink')}>
                  {b.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
