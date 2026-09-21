import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { StaffDashboardPage } from '@/features/dashboard';
import { HomePage } from '@/pages/HomePage';
import { ApprovalQueuePage, PriceReviewPage } from '@/features/approval';
import { HotelListPage, HotelDetailPage } from '@/features/accommodation';
import { RuleListPage } from '@/features/rules';
import { DeptDashboardPage, DeptReportPage } from '@/features/reports';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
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
        path: 'department/dashboard',
        element: <DeptDashboardPage />,
      },
      {
        path: 'department/reports',
        element: <DeptReportPage />,
      },
      {
        path: 'overview',
        element: <HomePage />,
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
        element: <ApprovalQueuePage />,
      },
      {
        path: 'approval/:id',
        element: <PriceReviewPage />,
      },
      {
        path: 'rules',
        element: <RuleListPage />,
      },
    ],
  },
]);

