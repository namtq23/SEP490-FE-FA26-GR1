import { Navigate } from 'react-router';

/** Đường dẫn cũ được giữ để bookmark tiếp tục mở đúng khu vực Nháp. */
export function DraftsPage() {
  return <Navigate to="/quotes?status=draft" replace />;
}
