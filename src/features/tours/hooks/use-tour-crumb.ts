import { useBreadcrumbTrailLabel } from '@/lib/breadcrumb-label';

const short = (name: string) => (name.length > 32 ? `${name.slice(0, 31)}…` : name);

/** Breadcrumb dùng tên chương trình rút gọn ở các màn hình con. */
export function useTourCrumb(tour: { id: number; code: string; name: string } | undefined) {
  useBreadcrumbTrailLabel(tour ? `/tours/${tour.id}` : null, tour ? short(tour.name) : null);
}
