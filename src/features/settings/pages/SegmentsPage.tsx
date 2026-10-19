import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { SegmentCard } from '../components/segments/SegmentCard';
import { SegmentSheet } from '../components/segments/SegmentSheet';
import { SettingsTabs } from '../components/SettingsTabs';
import { useCatalogUsage, useDeleteSegment, useSegments, useSetSegmentDisabled } from '../hooks/use-catalog';
import type { MarketSegment } from '../services/catalog.types';

/** S25 — Cấu hình › Phân khúc thị trường: thẻ phân khúc, Sheet sửa; đang dùng → Xoá vô hiệu + Tắt. */
export function SegmentsPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const segments = useSegments();
  const usage = useCatalogUsage();
  const toggle = useSetSegmentDisabled();
  const remove = useDeleteSegment();
  const [sheet, setSheet] = useState<{ open: boolean; segment?: MarketSegment }>({ open: false });
  const [deleting, setDeleting] = useState<MarketSegment | null>(null);

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm phân khúc
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Phân khúc quyết định cột giá trong bảng giá và markup gợi ý khi tạo báo giá${canEdit ? '' : ' · chỉ xem'}`}
        actions={addButton}
      />
      <SettingsTabs />
      {segments.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được phân khúc"
          detail={segments.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void segments.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : segments.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Đang tải phân khúc">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 w-full" />
          ))}
        </div>
      ) : !segments.data?.length ? (
        <EmptyState
          title="Chưa có phân khúc nào."
          description={canEdit ? 'Thêm phân khúc để bảng giá có cột giá.' : undefined}
          action={addButton || undefined}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {segments.data.map((s) => (
            <SegmentCard
              key={s.id}
              segment={s}
              usage={usage.data?.segments[s.id] ?? { sheets: 0, quotes: 0 }}
              canEdit={canEdit}
              canViewRates={can('rates.view')}
              onEdit={() => setSheet({ open: true, segment: s })}
              onToggle={() => toggle.mutate({ id: s.id, disabled: !s.disabled })}
              onDelete={() => setDeleting(s)}
              onViewRates={() => navigate(`/rates?segment=${s.id}`)}
            />
          ))}
        </div>
      )}
      {canEdit && (
        <SegmentSheet
          open={sheet.open}
          segment={sheet.segment}
          segments={segments.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá phân khúc ${deleting?.name ?? ''}?`}
        description="Phân khúc chưa dùng ở bảng giá hay báo giá nào. Xoá xong không khôi phục được."
        confirmLabel="Xoá phân khúc"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
