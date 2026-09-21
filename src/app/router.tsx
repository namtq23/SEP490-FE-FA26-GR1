import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { RoleProtectedRoute } from '@/components';
import { LoginPage, AuthGuard, PublicOnlyRoute } from '@/features/auth';
import { StaffDashboardPage } from '@/features/dashboard';
import { HomePage } from '@/pages/HomePage';
import { ApprovalQueuePage, PriceReviewPage } from '@/features/approval';
import { HotelListPage, HotelDetailPage, PriceSheetEditorPage } from '@/features/accommodation';
import { PartnerListPage, PartnerDetailPage } from '@/features/partners';
import { RuleListPage } from '@/features/rules';
import { DeptDashboardPage, DeptReportPage } from '@/features/reports';
import { SharedRuleApprovalPage } from '@/features/shared-rules';
import { PriceRepositoryPage } from '@/features/price-repository';
import { ManagerDashboardPage } from '@/features/manager-dashboard';
import { QuotationListPage, QuotationEditorPage } from '@/features/quotation';
import { SegmentManagementPage } from '@/features/segments';
import { AuditLogPage, UserListPage } from '@/features/admin';
import { SeasonManagementPage } from '@/features/seasons';
import { StarRatingManagementPage } from '@/features/catalog/star-ratings';
import { RolePermissionPage } from '@/features/admin/role-permissions';
import { PriceLookupPage } from '@/features/seller-price-lookup';
import { SellerDashboardPage } from '@/features/seller-dashboard';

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
        path: 'department/price-repository',
        element: <PriceRepositoryPage />,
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
        path: 'partners',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin', 'staff']}>
            <PartnerListPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'partners/:id',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin', 'staff']}>
            <PartnerDetailPage />
          </RoleProtectedRoute>
        ),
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
      {
        path: 'manager/dashboard',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}>
            <ManagerDashboardPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'manager',
        element: (
          <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}>
            <ManagerDashboardPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'quotes',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationListPage /></RoleProtectedRoute>,
      },
      {
        path: 'seller/dashboard',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><SellerDashboardPage /></RoleProtectedRoute>,
      },
      {
        path: 'seller/price-lookup',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><PriceLookupPage /></RoleProtectedRoute>,
      },
      {
        path: 'quotes/new',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationEditorPage /></RoleProtectedRoute>,
      },
      {
        path: 'quotes/:id',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationEditorPage /></RoleProtectedRoute>,
      },
      {
        path: 'admin/segments',
        element: (
          <RoleProtectedRoute allowedRoles={['admin', 'department_head', 'manager']}>
            <SegmentManagementPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'admin/seasons',
        element: (
          <RoleProtectedRoute allowedRoles={['admin', 'department_head', 'manager']}>
            <SeasonManagementPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'catalog/seasons',
        element: (
          <RoleProtectedRoute allowedRoles={['admin', 'department_head', 'manager', 'staff']}>
            <SeasonManagementPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'admin/audit-logs',
        element: (
          <RoleProtectedRoute allowedRoles={['admin', 'department_head', 'manager']}>
            <AuditLogPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'admin/star-ratings',
        element: (
          <RoleProtectedRoute allowedRoles={['admin']}>
            <StarRatingManagementPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'admin/roles',
        element: (
          <RoleProtectedRoute allowedRoles={['admin']}>
            <RolePermissionPage />
          </RoleProtectedRoute>
        ),
      },
      {
        path: 'admin/users',
        element: (
          <RoleProtectedRoute allowedRoles={['admin']}>
            <UserListPage />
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

