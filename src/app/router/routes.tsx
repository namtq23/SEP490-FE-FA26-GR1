import { Suspense } from 'react';
import { Outlet, type RouteObject } from 'react-router';
import type { Permission } from '@/lib/permissions';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { AppLoading } from '../guards/AppLoading';
import { LandingRedirect } from '../guards/LandingRedirect';
import { PublicOnly } from '../guards/PublicOnly';
import { RequireAuth } from '../guards/RequireAuth';
import { RequirePermission } from '../guards/RequirePermission';
import { AppShell } from '../layout/AppShell';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SettingsIndexRedirect } from './SettingsIndexRedirect';
import { AdminIndexRedirect } from './AdminIndexRedirect';
import { P } from './pages';
import { canOpenPath, type GuardHandle } from './route-access';
import type { RouteHandle } from './route-handle';

const crumb = (label: string) => ({ crumb: label });

/** RequirePermission + `handle.anyOf` từ cùng một mảng quyền (route-access.ts đọc lại khi xét URL "quay lại"). */
function guarded(anyOf: Permission[], crumbLabel?: string) {
  const handle: RouteHandle & GuardHandle = crumbLabel ? { crumb: crumbLabel, anyOf } : { anyOf };
  return { element: <RequirePermission anyOf={anyOf} />, handle };
}

/** Sau đăng nhập chỉ quay lại trang đang mở dở nếu người vừa đăng nhập mở được nó (theo chính cây route này). */
const canOpen = (path: string, can: (permission: Permission) => boolean) => canOpenPath(routes, path, can);

/**
 * Toàn bộ route theo EXPERIENCE › Information Architecture. Mỗi nhóm có RequirePermission:
 * gõ URL ngoài quyền → "Bạn không có quyền xem mục này." (menu không bao giờ dẫn tới đây).
 */
export const routes: RouteObject[] = [
  { element: <PublicOnly canOpen={canOpen} />, children: [{ path: '/login', element: <LoginPage /> }] },
  // Link trong email mở được cả khi đã đăng nhập (không chặn bởi PublicOnly).
  { path: '/reset-password', element: <ResetPasswordPage /> },
  // Form feedback công khai cho khách (QR của HDV): không đăng nhập, không AppShell.
  {
    path: '/f/:token',
    element: (
      <Suspense fallback={<AppLoading />}>
        <P.PublicFeedback />
      </Suspense>
    ),
  },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/quotes/:quoteId/print',
        ...guarded(['quotes.view']),
        children: [
          {
            index: true,
            element: (
              <Suspense fallback={<AppLoading />}>
                <P.QuotePrint />
              </Suspense>
            ),
          },
        ],
      },
      {
        path: '/quotes/:quoteId/guide-print',
        ...guarded(['quotes.view']),
        children: [
          {
            index: true,
            element: (
              <Suspense fallback={<AppLoading />}>
                <P.GuidePrint />
              </Suspense>
            ),
          },
        ],
      },
      {
        element: <AppShell />,
        children: [
          { index: true, handle: crumb('Việc của tôi'), element: <LandingRedirect /> },
          {
            path: 'partners',
            ...guarded(['quotes.view', 'rates.view', 'admin.view'], 'Đối tác đại lý'),
            children: [
              { index: true, element: <P.PartnerList /> },
              { path: ':partnerId', handle: crumb('Chi tiết đối tác'), element: <P.PartnerDetail /> },
            ],
          },
          {
            path: 'tour-requests',
            ...guarded(['quotes.view'], 'Yêu cầu tour'),
            children: [
              { index: true, element: <P.TourRequestList /> },
              { path: ':requestId', handle: crumb('Chi tiết yêu cầu'), element: <P.TourRequestDetail /> },
            ],
          },
          {
            path: 'suppliers',
            ...guarded(['suppliers.view'], 'Nhà cung cấp'),
            children: [
              { index: true, element: <P.SupplierList /> },
              {
                path: ':supplierId',
                handle: crumb('Hồ sơ NCC'),
                element: <Outlet />,
                children: [
                  { index: true, element: <P.SupplierProfile /> },
                  {
                    path: 'surveys/new',
                    ...guarded(['surveys.edit'], 'Phiếu khảo sát'),
                    children: [{ index: true, element: <P.SurveyForm /> }],
                  },
                  {
                    path: 'surveys/:surveyId',
                    ...guarded(['surveys.view'], 'Phiếu khảo sát'),
                    children: [{ index: true, element: <P.SurveyDetail /> }],
                  },
                ],
              },
            ],
          },
          {
            path: 'price-sheets',
            ...guarded(['price_sheets.view'], 'Bảng giá'),
            children: [
              { index: true, element: <P.PriceSheetList /> },
              {
                path: 'attractions/:attractionSupplierId',
                handle: crumb('Giá vé cảnh điểm'),
                element: <P.PriceSheetEditor />,
              },
              {
                path: 'visa/:visaSupplierId',
                handle: crumb('Giá visa'),
                element: <P.PriceSheetEditor />,
              },
              {
                path: 'new',
                ...guarded(['price_sheets.edit'], 'Tạo bảng giá'),
                children: [{ index: true, element: <P.PriceSheetEditor /> }],
              },
              { path: ':sheetId', handle: crumb('Trình nhập bảng giá'), element: <P.PriceSheetEditor /> },
            ],
          },
          {
            path: 'approvals',
            ...guarded(['approvals.view'], 'Duyệt giá'),
            children: [
              { index: true, element: <P.ApprovalQueue /> },
              { path: ':sheetId', handle: crumb('Màn duyệt'), element: <P.ApprovalReview /> },
            ],
          },
          {
            path: 'rates',
            ...guarded(['rates.view'], 'Kho giá'),
            children: [{ index: true, element: <P.RateSearch /> }],
          },
          {
            path: 'drafts',
            ...guarded(['quotes.edit'], 'Bản nháp'),
            children: [{ index: true, element: <P.Drafts /> }],
          },
          {
            path: 'group-operations',
            ...guarded(['quotes.edit', 'price_sheets.edit', 'rates.view'], 'Đoàn · Visa & Xe'),
            children: [{ index: true, element: <P.GroupOperations /> }],
          },
          {
            path: 'customer-groups',
            ...guarded(['quotes.edit'], 'Đoàn khách'),
            children: [{ index: true, element: <P.CustomerGroups /> }],
          },
          {
            path: 'visa-transport',
            ...guarded(['price_sheets.edit', 'rates.view'], 'Yêu cầu Visa'),
            children: [{ index: true, element: <P.VisaTransport /> }],
          },
          {
            path: 'tours',
            ...guarded(['quotes.view', 'tours.moderate'], 'Chương trình tour'),
            children: [
              { index: true, element: <P.TourList /> },
              {
                path: 'new',
                ...guarded(['quotes.edit'], 'Tạo chương trình'),
                children: [{ index: true, element: <P.TourForm /> }],
              },
              {
                path: ':tourId',
                handle: crumb('Chi tiết chương trình'),
                children: [
                  { index: true, element: <P.TourDetail /> },
                  {
                    path: 'edit',
                    ...guarded(['quotes.edit'], 'Sửa thông tin'),
                    children: [{ index: true, element: <P.TourForm /> }],
                  },
                  {
                    path: 'days/:dayNumber/edit',
                    ...guarded(['quotes.edit'], 'Soạn lịch trình'),
                    children: [{ index: true, element: <P.TourDayEdit /> }],
                  },
                  {
                    path: 'quotation/new',
                    ...guarded(['quotes.edit'], 'Tạo báo giá'),
                    children: [{ index: true, element: <P.TourQuote /> }],
                  },
                ],
              },
            ],
          },
          {
            path: 'quotes',
            ...guarded(['quotes.view'], 'Báo giá'),
            children: [
              { index: true, element: <P.QuoteList /> },
              {
                path: 'new',
                ...guarded(['quotes.edit'], 'Tạo báo giá'),
                children: [{ index: true, element: <P.QuoteBuilder /> }],
              },
              { path: ':quoteId', handle: crumb('Trình tạo báo giá'), element: <P.QuoteBuilder /> },
              {
                path: ':quoteId/compare',
                handle: crumb('So sánh phiên bản'),
                element: <P.QuoteComparison />,
              },
              { path: ':quoteId/program', handle: crumb('Chương trình đoàn'), element: <P.GroupProgram /> },
              { path: ':quoteId/estimate', handle: crumb('Dự toán'), element: <P.QuoteEstimate /> },
              { path: ':quoteId/feedback', handle: crumb('Feedback'), element: <P.QuoteFeedback /> },
            ],
          },
          {
            path: 'rules',
            handle: crumb('Quy tắc giá'),
            children: [
              {
                ...guarded(['rules.view']),
                children: [
                  { index: true, element: <P.Rules /> },
                  {
                    path: 'exceptions',
                    handle: crumb('Ngoại lệ nhà cung cấp'),
                    element: <P.RuleExceptions />,
                  },
                ],
              },
              {
                path: 'shared',
                ...guarded(['shared_rules.view'], 'Quy tắc dùng chung'),
                children: [{ index: true, element: <P.SharedRules /> }],
              },
            ],
          },
          {
            path: 'reports',
            ...guarded(['reports.view'], 'Báo cáo'),
            children: [
              { index: true, element: <P.Reports /> },
              { path: 'feedback', handle: crumb('Feedback'), element: <P.FeedbackReport /> },
            ],
          },
          {
            // Cấu hình: tab Hình nền mở cho mọi vai trò; các danh mục nền cần catalog.view.
            path: 'settings',
            handle: crumb('Cấu hình'),
            children: [
              { index: true, element: <SettingsIndexRedirect /> },
              { path: 'backdrop', handle: crumb('Hình nền'), element: <P.BackdropSettings /> },
              {
                ...guarded(['catalog.view']),
                children: [
                  { path: 'seasons', handle: crumb('Mùa'), element: <P.Seasons /> },
                  { path: 'segments', handle: crumb('Phân khúc thị trường'), element: <P.Segments /> },
                  { path: 'star-tiers', handle: crumb('Hạng sao'), element: <P.StarTiers /> },
                  {
                    path: 'contract-kinds',
                    handle: crumb('Loại hợp đồng'),
                    element: <P.ContractKinds />,
                  },
                  {
                    path: 'vehicle-types',
                    handle: crumb('Loại xe'),
                    element: <P.VehicleTypes />,
                  },
                  { path: 'visa-types', handle: crumb('Loại visa'), element: <P.VisaTypes /> },
                  { path: 'visa-exemptions', handle: crumb('Miễn visa'), element: <P.VisaExemptions /> },
                  { path: 'feedback', handle: crumb('Feedback'), element: <P.FeedbackSettings /> },
                  { path: 'exchange-rates', handle: crumb('Tỷ giá'), element: <P.ExchangeRates /> },
                ],
              },
            ],
          },
          {
            path: 'admin',
            handle: crumb('Quản trị'),
            children: [
              { index: true, element: <AdminIndexRedirect /> },
              {
                ...guarded(['admin.view']),
                children: [
                  { path: 'users', handle: crumb('Người dùng'), element: <P.Users /> },
                  { path: 'roles', handle: crumb('Vai trò & quyền'), element: <P.RolesPermissions /> },
                  { path: 'regions', handle: crumb('Khu vực'), element: <P.Regions /> },
                  {
                    path: 'audit-log',
                    handle: crumb('Nhật ký'),
                    children: [{ index: true, element: <P.AuditLog /> }],
                  },
                ],
              },
            ],
          },
          // Ai đăng nhập cũng mở được (hướng dẫn cho nhân viên mới).
          { path: 'help', handle: crumb('Trợ giúp'), element: <P.Help /> },
          { path: '403', handle: crumb('Không có quyền'), element: <ForbiddenPage /> },
          { path: '*', handle: crumb('Không tìm thấy'), element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
