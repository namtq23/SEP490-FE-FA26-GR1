import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PROFILE_TAB_LABELS, type ProfileTab } from './profile-tabs';

interface ProfileTabsProps {
  value: ProfileTab;
  onChange: (tab: ProfileTab) => void;
  /** Tab hiển thị (Khảo sát chỉ với khách sạn) + số đếm. */
  tabs: { tab: ProfileTab; count?: number }[];
  panels: Partial<Record<ProfileTab, ReactNode>>;
}

/** Tabs gạch chân của Hồ sơ NCC — Tổng quan · Dịch vụ · Hợp đồng · Bảng giá · Khảo sát · Liên hệ (có số đếm). */
export function ProfileTabs({ value, onChange, tabs, panels }: ProfileTabsProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as ProfileTab)} className="gap-5">
      <TabsList
        variant="line"
        className="h-auto w-full justify-start gap-4 rounded-none border-b border-rule-strong p-0"
      >
        {tabs.map(({ tab, count }) => (
          <TabsTrigger key={tab} value={tab} className="h-10 flex-none rounded-none px-1 text-body">
            {PROFILE_TAB_LABELS[tab]}
            {count !== undefined && (
              <span className="text-caption font-normal text-ink-3 tabular-nums">{count}</span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ tab }) => (
        <TabsContent key={tab} value={tab}>
          {panels[tab]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
