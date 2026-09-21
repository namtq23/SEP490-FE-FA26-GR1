import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { RoleProtectedRoute } from '@/components';
import { LoginPage, AuthGuard, PublicOnlyRoute } from '@/features/auth';
import { StaffDashboardPage } from '@/features/dashboard';
import { HomePage } from '@/pages/HomePage';
import { ApprovalQueuePage, PriceReviewPage } from '@/features/approval';
import { HotelListPage, HotelDetailPage } from '@/features/accommodation';
import { RuleListPage } from '@/features/rules';
import { PriceSheetEditorPage } from '@/features/accommodation';
import { DeptDashboardPage, DeptReportPage } from '@/features/reports';
import { SharedRuleApprovalPage } from '@/features/shared-rules';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: '/',
    element: (
      <AuthGuard>
        <AppLayout />
      </AuthGuard>
    ),
    children: [
      {
        index: true,
        element: <StaffDashboardPage />,
      },
      {
        path: 'dashboard',
        element: <StaffDashboardPage />,
      },
      {
        path: 'price-sheets',
        element: (
          <RoleProtectedRoute allowedRoles={['staff', 'manager', 'admin']}>
            <PriceSheetEditorPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'price-sheets/:id',
        element: (
          <RoleProtectedRoute allowedRoles={['staff', 'manager', 'admin']}>
            <PriceSheetEditorPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'department/dashboard',
        element: (
          <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}>
            <DeptDashboardPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'department/reports',
        element: (
          <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}>
            <DeptReportPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'department/shared-rules',
        element: (
          <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}>
            <SharedRuleApprovalPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'overview',
        element: (
          <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}>
            <HomePage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'hotels',
        element: <HotelListPage />,
      },
      {
        path: 'hotels/:id',
        element: <HotelDetailPage />,
      },
      {
        path: 'approval',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}>
            <ApprovalQueuePage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'approval/:id',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}>
            <PriceReviewPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'rules',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}>
            <RuleListPage />
          </RoleProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

