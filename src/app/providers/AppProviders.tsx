import { QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BreadcrumbLabelContext } from '@/lib/breadcrumb-label';
import { AuthProvider } from '@/features/auth/components/AuthProvider';
import { createQueryClient } from './query-client';
import { StoreQuerySync } from './StoreQuerySync';
import { LanguageProvider } from './LanguageProvider';
import { ThemeProvider } from './ThemeProvider';

/** Theme (lớp .dark, mặc định theo hệ điều hành) · TanStack Query · đồng bộ kho mock · phiên · tooltip · toast. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  const [crumbLabel, setCrumbLabel] = useState<string | null>(null);
  const [trail, setTrail] = useState<Record<string, string>>({});
  const setTrailLabel = useCallback(
    (path: string, label: string | null) =>
      setTrail((cur) => {
        if ((cur[path] ?? null) === label) return cur;
        const next = { ...cur };
        if (label === null) delete next[path];
        else next[path] = label;
        return next;
      }),
    [],
  );
  const crumb = useMemo(
    () => ({ label: crumbLabel, setLabel: setCrumbLabel, trail, setTrailLabel }),
    [crumbLabel, trail, setTrailLabel],
  );

  return (
    <ThemeProvider>
      <LanguageProvider>
        <QueryClientProvider client={queryClient}>
          <StoreQuerySync />
          <AuthProvider>
            <TooltipProvider delayDuration={300}>
              <BreadcrumbLabelContext.Provider value={crumb}>{children}</BreadcrumbLabelContext.Provider>
              <Toaster position="bottom-right" />
            </TooltipProvider>
          </AuthProvider>
        </QueryClientProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
