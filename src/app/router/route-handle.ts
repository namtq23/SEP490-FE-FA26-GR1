/** `handle` của route: nhãn breadcrumb. Trang chi tiết đặt nhãn cuối bằng useBreadcrumbLabel(). */
export interface RouteHandle {
  crumb?: string;
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && 'crumb' in value;
}
