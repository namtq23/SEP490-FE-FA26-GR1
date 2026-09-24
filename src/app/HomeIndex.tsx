import { Navigate } from 'react-router-dom';
import { useAuth } from '@/app/authContext';
import { StaffDashboardPage } from '@/features/dashboard';

// Admin không dùng dashboard nghiệp vụ → đưa thẳng về màn quản trị
export function HomeIndex() {
  const { user } = useAuth();
  if (user.role === 'admin') return <Navigate to="/admin/users" replace />;
  return <StaffDashboardPage />;
}
