import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { RoleProtectedRoute } from '@/components';
import { StaffDashboardPage } from '@/features/dashboard';
import { HomePage } from '@/pages/HomePage';
import { ApprovalQueuePage, PriceReviewPage } from '@/features/approval';
import { HotelListPage, HotelDetailPage, PriceSheetEditorPage } from '@/features/accommodation';
import { RuleListPage } from '@/features/rules';
import { DeptDashboardPage, DeptReportPage } from '@/features/reports';
import { QuotationListPage, QuotationEditorPage } from '@/features/quotation';
import { SharedRuleApprovalPage } from '@/features/shared-rules';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <StaffDashboardPage /> },
      { path: 'dashboard', element: <StaffDashboardPage /> },
      {
        path: 'price-sheets',
        element: <RoleProtectedRoute allowedRoles={['staff', 'manager', 'admin']}><PriceSheetEditorPage /></RoleProtectedRoute>,
      },
      {
        path: 'price-sheets/:id',
        element: <RoleProtectedRoute allowedRoles={['staff', 'manager', 'admin']}><PriceSheetEditorPage /></RoleProtectedRoute>,
      },
      { path: 'department/dashboard', element: <DeptDashboardPage /> },
      { path: 'department/reports', element: <DeptReportPage /> },
      {
        path: 'department/shared-rules',
        element: <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}><SharedRuleApprovalPage /></RoleProtectedRoute>,
      },
      {
        path: 'overview',
        element: <RoleProtectedRoute allowedRoles={['department_head', 'manager', 'admin']}><HomePage /></RoleProtectedRoute>,
      },
      { path: 'hotels', element: <HotelListPage /> },
      { path: 'hotels/:id', element: <HotelDetailPage /> },
      {
        path: 'approval',
        element: <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}><ApprovalQueuePage /></RoleProtectedRoute>,
      },
      {
        path: 'approval/:id',
        element: <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}><PriceReviewPage /></RoleProtectedRoute>,
      },
      {
        path: 'rules',
        element: <RoleProtectedRoute allowedRoles={['manager', 'department_head', 'admin']}><RuleListPage /></RoleProtectedRoute>,
      },
      {
        path: 'quotes',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationListPage /></RoleProtectedRoute>,
      },
      {
        path: 'quotes/new',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationEditorPage /></RoleProtectedRoute>,
      },
      {
        path: 'quotes/:id',
        element: <RoleProtectedRoute allowedRoles={['seller', 'manager', 'admin']}><QuotationEditorPage /></RoleProtectedRoute>,
      },
    ],
  },
]);
