import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { SinglePageLayout } from '../layout/SinglePageLayout';

interface NotFoundPageProps {
  /** Câu cụ thể, vd "Không tìm thấy báo giá BG-2026-0199 — có thể mã sai hoặc đã bị xoá." */
  message?: string;
  /** Liên kết "Về danh sách". */
  listTo?: string;
}

/** 404 — trang đơn, đưa về danh sách / trang chính. */
export function NotFoundPage({ message, listTo }: NotFoundPageProps) {
  const { user } = useAuth();
  const { landing } = usePermissions();
  return (
    <SinglePageLayout embedded={!!user}>
      <div className="flex flex-col items-start gap-4">
        <SearchX aria-hidden className="size-8 text-ink-3" strokeWidth={1.5} />
        <h1 className="font-serif text-display">{message ?? 'Không tìm thấy trang này.'}</h1>
        {!message && <p className="text-body text-ink-2">Đường dẫn có thể đã cũ hoặc gõ sai.</p>}
        <div className="flex gap-2">
          {listTo && (
            <Button variant="outline" asChild>
              <Link to={listTo}>Về danh sách</Link>
            </Button>
          )}
          <Button asChild>
            <Link to={user ? landing : '/login'}>Về trang chính</Link>
          </Button>
        </div>
      </div>
    </SinglePageLayout>
  );
}
