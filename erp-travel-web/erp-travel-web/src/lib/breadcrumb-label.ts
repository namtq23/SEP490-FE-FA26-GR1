import { createContext, useContext, useEffect } from 'react';

/**
 * Cho trang chi tiết đặt nhãn breadcrumb bằng tên thực thể: mục cuối (vd tên NCC thay "Hồ sơ NCC") và
 * mục giữa theo đường dẫn (vd phiếu khảo sát đặt tên NCC cho mục "/suppliers/:id").
 */
export interface BreadcrumbLabelValue {
  label: string | null;
  setLabel: (label: string | null) => void;
  /** Nhãn theo đường dẫn của mục giữa. */
  trail: Readonly<Record<string, string>>;
  setTrailLabel: (path: string, label: string | null) => void;
}

export const BreadcrumbLabelContext = createContext<BreadcrumbLabelValue>({
  label: null,
  setLabel: () => undefined,
  trail: {},
  setTrailLabel: () => undefined,
});

export function useBreadcrumbLabel(label: string | null | undefined): void {
  const { setLabel } = useContext(BreadcrumbLabelContext);
  useEffect(() => {
    setLabel(label ?? null);
    return () => setLabel(null);
  }, [label, setLabel]);
}

/** Đặt nhãn cho mục breadcrumb ở `path` (không phải mục cuối) khi trang đang mở. */
export function useBreadcrumbTrailLabel(
  path: string | null | undefined,
  label: string | null | undefined,
): void {
  const { setTrailLabel } = useContext(BreadcrumbLabelContext);
  useEffect(() => {
    if (!path) return;
    setTrailLabel(path, label ?? null);
    return () => setTrailLabel(path, null);
  }, [path, label, setTrailLabel]);
}

export function useCurrentBreadcrumbLabel(): string | null {
  return useContext(BreadcrumbLabelContext).label;
}

export function useBreadcrumbTrail(): Readonly<Record<string, string>> {
  return useContext(BreadcrumbLabelContext).trail;
}
