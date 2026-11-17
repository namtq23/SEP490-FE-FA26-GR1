import { useBreadcrumbTrailLabel } from '@/lib/breadcrumb-label';

const short = (name: string) => (name.length > 32 ? `${name.slice(0, 31)}…` : name);

/** Breadcrumb mục tour hiện tên tour (rút gọn) thay cho "Chi tiết tour" ở mọi màn con của tour. */
export function useTourCrumb(tour: { id: number; code: string; name: string } | undefined) {
  useBreadcrumbTrailLabel(tour ? `/tours/${tour.id}` : null, tour ? short(tour.name) : null);
}
