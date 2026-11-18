import type { ReactNode } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { RulesTabs } from './RulesTabs';

/** Đầu khu Quy tắc giá: tiêu đề + (mô tả nếu tab cần giải thích) + tối đa 1 nút chính, rồi tab. */
export function RulesHeader({ description, action }: { description?: ReactNode; action?: ReactNode }) {
  return (
    <>
      <PageHeader title="Quy tắc giá" description={description} actions={action} />
      <RulesTabs />
    </>
  );
}
