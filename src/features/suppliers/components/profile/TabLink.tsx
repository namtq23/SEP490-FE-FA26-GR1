import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import type { ProfileTab } from './profile-tabs';

/** Liên kết chuyển tab trong hồ sơ NCC (ghi `?tab=` lên URL). */
export function TabLink({ tab, children }: { tab: ProfileTab; children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <Link
      to={`${pathname}?tab=${tab}`}
      replace
      className="inline-flex items-center gap-1 text-table font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}
