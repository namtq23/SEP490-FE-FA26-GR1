import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useFeedbackQuestions } from '@/features/quotes/hooks/use-quotation-feedback';
import { FeedbackCriteriaTable } from '../components/feedback/FeedbackCriteriaTable';
import { FeedbackCriterionSheet } from '../components/feedback/FeedbackCriterionSheet';
import { FeedbackFormContent } from '../components/feedback/FeedbackFormContent';
import { FeedbackFormLinks } from '../components/feedback/FeedbackFormLinks';
import { SettingsTabs } from '../components/SettingsTabs';
import { useFeedbackCriteria, useFeedbackForms } from '../hooks/use-feedback-settings';
import type { FeedbackCriterion } from '../services/feedback-settings.api';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={`feedback-step-${n}`}>
      <div>
        <h2 id={`feedback-step-${n}`} className="font-serif text-section text-ink">
          {n}. {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

/**
 * Cấu hình › Feedback (UC-D04): (1) tiêu chí chấm 1–5 dùng chung mọi tour, (2) link Google Form / 问卷星,
 * (3) nội dung form sinh từ tiêu chí — script tạo Google Form tự động và danh sách câu cho 问卷星.
 */
export function FeedbackSettingsPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const criteria = useFeedbackCriteria();
  const forms = useFeedbackForms();
  const questions = useFeedbackQuestions();
  const [sheet, setSheet] = useState<{ open: boolean; criterion?: FeedbackCriterion }>({ open: false });

  const failed = criteria.error ?? forms.error ?? questions.error;

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Tiêu chí và form feedback dùng chung mọi tour${canEdit ? '' : ' · chỉ xem'}`}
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
      ) : !criteria.data || !forms.data || !questions.data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          <Step
            n={1}
            title="Tiêu chí chấm điểm (1–5)"
          >
            <FeedbackCriteriaTable
              criteria={criteria.data}
              canEdit={canEdit}
              onEdit={(criterion) => setSheet({ open: true, criterion })}
            />
          </Step>
          <Step
            n={2}
            title="Link form dùng chung mọi tour"
          >
            <FeedbackFormLinks forms={forms.data} canEdit={canEdit} />
          </Step>
          <Step
            n={3}
            title="Nội dung form"
          >
            <FeedbackFormContent questions={questions.data} />
          </Step>
        </>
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
