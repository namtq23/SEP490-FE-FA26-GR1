import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { GROUP_TABS, type GroupTab } from './group-list';

/** Tab trạng thái đoàn có số đếm, cùng kiểu tab trạng thái của danh sách báo giá. */
export function GroupStatusTabs({
  value,
  counts,
  onChange,
  children,
}: {
  value: GroupTab;
  counts: Record<GroupTab, number> | undefined;
  onChange: (tab: GroupTab) => void;
  children: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as GroupTab)} className="gap-4">
      <div className="border-b border-rule">
        <TabsList variant="line" aria-label="Lọc theo trạng thái đoàn" className="h-9">
          {/* Ẩn tab đang trống (vd Huỷ 0) trừ khi đang chọn. */}
          {GROUP_TABS.filter(
            (t) => !counts || t.value === 'all' || t.value === value || counts[t.value] > 0,
          ).map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="group/tab gap-2 px-3">
              {t.label}
              {counts && (
                <span
                  className={cn(
                    'num rounded-full bg-sheet-2 px-1.5 text-caption text-ink-3',
                    'group-data-[state=active]/tab:bg-primary-wash group-data-[state=active]/tab:text-primary-ink',
                  )}
                >
                  {counts[t.value]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={value} className="flex flex-col gap-4">
        {children}
      </TabsContent>
    </Tabs>
  );
}
