import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { FeedbackCriteriaTable } from '../components/feedback/FeedbackCriteriaTable';
import { FeedbackCriterionSheet } from '../components/feedback/FeedbackCriterionSheet';
import { SettingsTabs } from '../components/SettingsTabs';
import { useFeedbackCriteria } from '../hooks/use-feedback-settings';
import type { FeedbackCriterion } from '../services/feedback-settings.api';

/**
 * Cấu hình › Feedback (UC-D04): tiêu chí chấm 1–5 dùng chung mọi tour. Form feedback do hệ thống tự dựng
 * từ các tiêu chí đang bật (link riêng mỗi đoàn ở màn Đoàn khách), không còn dùng Google Form / 问卷星.
 */
export function FeedbackSettingsPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const criteria = useFeedbackCriteria();
  const [sheet, setSheet] = useState<{ open: boolean; criterion?: FeedbackCriterion }>({ open: false });

  const failed = criteria.error;

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Tiêu chí chấm điểm trên form feedback${canEdit ? '' : ' · chỉ xem'}`}
        actions={
          canEdit && (
            <Button onClick={() => setSheet({ open: true })}>
              <Plus aria-hidden /> Thêm tiêu chí
            </Button>
          )
        }
      />
      <SettingsTabs />
      {failed ? (
        <Banner variant="danger" title="Chưa tải được cấu hình feedback" detail={failed.message} />
      ) : !criteria.data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <FeedbackCriteriaTable
          criteria={criteria.data}
          canEdit={canEdit}
          onEdit={(criterion) => setSheet({ open: true, criterion })}
        />
      )}
      {canEdit && (
        <FeedbackCriterionSheet
          open={sheet.open}
          criterion={sheet.criterion}
          criteria={criteria.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
    </div>
  );
}
