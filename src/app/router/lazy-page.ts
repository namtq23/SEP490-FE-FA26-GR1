import { lazy, type ComponentType } from 'react';

/** Tải trang theo route (tách bundle). `name` là tên export của trang. */
export function lazyPage<M extends Record<string, unknown>, K extends keyof M & string>(
  loader: () => Promise<M>,
  name: K,
) {
  return lazy(async () => ({ default: (await loader())[name] as ComponentType }));
}
