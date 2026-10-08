import { ShieldOff } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { SinglePageLayout } from '../layout/SinglePageLayout';

/** 403 — "Bạn không có quyền xem mục này." + về trang đích theo vai trò. */
export function ForbiddenPage() {
  const { user } = useAuth();
  const { landing } = usePermissions();
  return (
    <SinglePageLayout embedded={!!user}>
      <div className="flex flex-col items-start gap-4">
        <ShieldOff aria-hidden className="size-8 text-ink-3" strokeWidth={1.5} />
        <h1 className="font-serif text-display">Bạn không có quyền xem mục này.</h1>
        <p className="text-body text-ink-2">
          Mục này nằm ngoài quyền của vai trò hiện tại. Nếu cần truy cập, liên hệ Quản trị để được cấp quyền.
        </p>
        <Button asChild>
          <Link to={user ? landing : '/login'}>Về trang chính</Link>
        </Button>
      </div>
    </SinglePageLayout>
  );
}
