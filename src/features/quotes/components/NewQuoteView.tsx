import { useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import { useCreateQuotation, usePartnerSuggestions } from '../hooks/use-quotes';
import { headerToFormValues } from '../utils/quote-form-schema';
import { QuoteHeaderForm } from './QuoteHeaderForm/QuoteHeaderForm';

const DEFAULTS = {
  ...headerToFormValues({ groupFoc: 0, exchangeRate: 26_000, noShopping: false }),
  days: '',
  nights: '',
};

/** "Tạo báo giá": form thông tin đoàn → tạo Nháp rồi mở Trình tạo để thêm dịch vụ theo ngày. */
export function NewQuoteView() {
  const navigate = useNavigate();
  const create = useCreateQuotation();
  const segments = useSegments();
  const partners = usePartnerSuggestions().data ?? [];
  const [dirty, setDirty] = useState(false);
  const created = useRef(false);
  const proceeding = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !created.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useBreadcrumbLabel('Tạo báo giá');

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Tạo báo giá"
        description="Nhập thông tin đoàn; sau đó thêm dịch vụ theo từng ngày từ Kho giá."
      />
      <section
        className="max-w-form rounded-xl border border-rule bg-sheet p-5 shadow-card"
        aria-label="Thông tin đoàn"
      >
        {segments.isLoading ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <QuoteHeaderForm
            mode="create"
            columns={2}
            initial={DEFAULTS}
            segments={segments.data ?? []}
            partners={partners}
            onDirtyChange={setDirty}
            onCancel={() => navigate('/quotes')}
            onSubmit={async (header) => {
              try {
                const quote = await create.mutateAsync(header);
                created.current = true;
                navigate(`/quotes/${quote.id}`, { replace: true });
              } catch {
                // Lỗi đã báo bằng toast; giữ dữ liệu đã nhập.
              }
            }}
          />
        )}
      </section>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) =>
          !open && !proceeding.current && blocker.state === 'blocked' && blocker.reset()
        }
        title="Bỏ thay đổi chưa lưu?"
        description="Thông tin đoàn vừa nhập chưa được tạo thành báo giá."
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => {
          if (blocker.state !== 'blocked') return;
          proceeding.current = true;
          blocker.proceed();
        }}
      />
    </div>
  );
}
