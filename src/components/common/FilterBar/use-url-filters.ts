import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Bộ lọc ghi lên URL (EXPERIENCE › FilterBar). `defaults` khai báo các khoá và giá trị mặc định;
 * giá trị bằng mặc định không ghi lên URL.
 */
export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useSearchParams();

  const values = useMemo(() => {
    const out = { ...defaults };
    (Object.keys(defaults) as (keyof T)[]).forEach((k) => {
      const v = params.get(String(k));
      if (v !== null) out[k] = v as T[keyof T];
    });
    return out;
  }, [params, defaults]);

  const setFilter = useCallback(
    (key: keyof T, value: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === '' || value === defaults[key]) next.delete(String(key));
          else next.set(String(key), value);
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams, defaults],
  );

  const clear = useCallback(() => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.keys(defaults).forEach((k) => next.delete(k));
        return next;
      },
      { replace: true },
    );
  }, [setParams, defaults]);

  const isFiltered = (Object.keys(defaults) as (keyof T)[]).some((k) => values[k] !== defaults[k]);
  return { values, setFilter, clear, isFiltered };
}
