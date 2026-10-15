import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** Toast (Sonner) — màu theo token, không inline style. */
const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = 'light' } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps['theme']}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-success" />,
        info: <InfoIcon className="size-4 text-primary" />,
        warning: <TriangleAlertIcon className="size-4 text-gold" />,
        error: <OctagonXIcon className="size-4 text-danger" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            '!rounded-md !border !border-border !bg-popover !text-popover-foreground !font-sans !text-table',
          description: '!text-caption !text-ink-3',
          actionButton: '!bg-primary !text-primary-foreground !rounded-md',
          cancelButton: '!bg-sheet-2 !text-ink-2 !rounded-md',
          error: '!border-danger',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
