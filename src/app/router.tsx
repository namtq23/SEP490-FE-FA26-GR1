import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { ApprovalQueuePage, PriceReviewPage } from '@/features/approval';
import { RuleListPage } from '@/features/rules';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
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

