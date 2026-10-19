import { Construction } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from '../EmptyState';
import { PageHeader } from '../PageHeader';

interface PagePlaceholderProps {
  title: ReactNode;
  code?: ReactNode;
  status?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Mã màn Stitch dự kiến, vd "S10". */
  screen?: string;
  /** Mô tả nội dung màn sẽ dựng. */
  scope?: string;
  children?: ReactNode;
}

/** Thân trang tạm (PageHeader + "Đang xây dựng") — agent sau chỉ thay phần thân trang. */
export function PagePlaceholder({
  title,
  code,
  status,
  description,
  actions,
  screen,
  scope,
  children,
}: PagePlaceholderProps) {
  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader title={title} code={code} status={status} description={description} actions={actions} />
      {children}
      <EmptyState
        icon={Construction}
        title="Đang xây dựng"
        description={[scope, screen ? `Thiết kế: Stitch ${screen}.` : null].filter(Boolean).join(' ')}
      />
    </div>
  );
}
