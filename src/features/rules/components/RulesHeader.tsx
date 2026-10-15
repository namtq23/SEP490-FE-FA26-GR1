import type { ReactNode } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { RulesTabs } from './RulesTabs';

/** Đầu khu Quy tắc giá: tiêu đề + mô tả + tối đa 1 nút chính, rồi tab. */
export function RulesHeader({ description, action }: { description?: ReactNode; action?: ReactNode }) {
  return (
    <>
      <PageHeader
        title="Quy tắc giá"
        description={
          description ?? 'Thiết lập tự động phụ thu, giảm giá, FOC và các điều kiện áp dụng cho báo giá tour'
        }
        actions={action}
      />
      <RulesTabs />
    </>
  );
}
