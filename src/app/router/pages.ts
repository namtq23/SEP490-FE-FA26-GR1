import { lazyPage } from './lazy-page';

/** Trang theo feature — tải lười. Agent sau chỉ thay thân trang trong thư mục feature. */
export const P = {
  CustomerGroups: lazyPage(
    () => import('@/features/group-operations/GroupOperationsPage'),
    'CustomerGroupsPage',
  ),
  VisaTransport: lazyPage(
    () => import('@/features/group-operations/GroupOperationsPage'),
    'VisaTransportPage',
  ),
  GroupOperations: lazyPage(
    () => import('@/features/group-operations/GroupOperationsPage'),
    'GroupOperationsPage',
  ),
  TourList: lazyPage(() => import('@/features/tours/pages/TourListPage'), 'TourListPage'),
  TourForm: lazyPage(() => import('@/features/tours/pages/TourFormPage'), 'TourFormPage'),
  TourDetail: lazyPage(() => import('@/features/tours/pages/TourDetailPage'), 'TourDetailPage'),
  TourDayEdit: lazyPage(() => import('@/features/tours/pages/TourDayEditPage'), 'TourDayEditPage'),
  TourQuote: lazyPage(() => import('@/features/tours/pages/TourQuotePage'), 'TourQuotePage'),
  Drafts: lazyPage(() => import('@/features/tours/pages/DraftsPage'), 'DraftsPage'),
  GroupProgram: lazyPage(() => import('@/features/tours/pages/GroupProgramPage'), 'GroupProgramPage'),
  PartnerList: lazyPage(() => import('@/features/partners/pages/PartnerListPage'), 'PartnerListPage'),
  PartnerDetail: lazyPage(() => import('@/features/partners/pages/PartnerDetailPage'), 'PartnerDetailPage'),
  TourRequestList: lazyPage(
    () => import('@/features/tour-requests/pages/TourRequestListPage'),
    'TourRequestListPage',
  ),
  TourRequestDetail: lazyPage(
    () => import('@/features/tour-requests/pages/TourRequestDetailPage'),
    'TourRequestDetailPage',
  ),
  SupplierList: lazyPage(() => import('@/features/suppliers/pages/SupplierListPage'), 'SupplierListPage'),
  SupplierProfile: lazyPage(
    () => import('@/features/suppliers/pages/SupplierProfilePage'),
    'SupplierProfilePage',
  ),
  SurveyForm: lazyPage(() => import('@/features/surveys/pages/SurveyFormPage'), 'SurveyFormPage'),
  SurveyDetail: lazyPage(() => import('@/features/surveys/pages/SurveyDetailPage'), 'SurveyDetailPage'),
  PriceSheetList: lazyPage(
    () => import('@/features/price-sheets/pages/PriceSheetListPage'),
    'PriceSheetListPage',
  ),
  PriceSheetEditor: lazyPage(
    () => import('@/features/price-sheets/pages/PriceSheetEditorPage'),
    'PriceSheetEditorPage',
  ),
  ApprovalQueue: lazyPage(() => import('@/features/approvals/pages/ApprovalQueuePage'), 'ApprovalQueuePage'),
  ApprovalReview: lazyPage(
    () => import('@/features/approvals/pages/ApprovalReviewPage'),
    'ApprovalReviewPage',
  ),
  RateSearch: lazyPage(() => import('@/features/rates/pages/RateSearchPage'), 'RateSearchPage'),
  QuoteList: lazyPage(() => import('@/features/quotes/pages/QuoteListPage'), 'QuoteListPage'),
  QuoteBuilder: lazyPage(() => import('@/features/quotes/pages/QuoteBuilderPage'), 'QuoteBuilderPage'),
  QuoteComparison: lazyPage(
    () => import('@/features/quotes/pages/QuoteComparisonPage'),
    'QuoteComparisonPage',
  ),
  PublicFeedback: lazyPage(
    () => import('@/features/feedback-form/pages/PublicFeedbackPage'),
    'PublicFeedbackPage',
  ),
  QuotePrint: lazyPage(() => import('@/features/quotes/pages/QuotePrintPage'), 'QuotePrintPage'),
  GuidePrint: lazyPage(() => import('@/features/quotes/pages/GuidePrintPage'), 'GuidePrintPage'),
  QuoteEstimate: lazyPage(() => import('@/features/quotes/pages/QuoteEstimatePage'), 'QuoteEstimatePage'),
  QuoteFeedback: lazyPage(() => import('@/features/quotes/pages/QuoteFeedbackPage'), 'QuoteFeedbackPage'),
  Rules: lazyPage(() => import('@/features/rules/pages/RulesPage'), 'RulesPage'),
  Help: lazyPage(() => import('@/features/help/pages/HelpPage'), 'HelpPage'),
  RuleExceptions: lazyPage(() => import('@/features/rules/pages/RuleExceptionsPage'), 'RuleExceptionsPage'),
  SharedRules: lazyPage(() => import('@/features/rules/pages/SharedRulesPage'), 'SharedRulesPage'),
  Reports: lazyPage(() => import('@/features/reports/pages/ReportsPage'), 'ReportsPage'),
  FeedbackReport: lazyPage(() => import('@/features/reports/pages/FeedbackReportPage'), 'FeedbackReportPage'),
  BackdropSettings: lazyPage(
    () => import('@/features/settings/pages/BackdropSettingsPage'),
    'BackdropSettingsPage',
  ),
  ExchangeRates: lazyPage(() => import('@/features/settings/pages/ExchangeRatesPage'), 'ExchangeRatesPage'),
  Seasons: lazyPage(() => import('@/features/settings/pages/SeasonsPage'), 'SeasonsPage'),
  Segments: lazyPage(() => import('@/features/settings/pages/SegmentsPage'), 'SegmentsPage'),
  StarTiers: lazyPage(() => import('@/features/settings/pages/StarTiersPage'), 'StarTiersPage'),
  ContractKinds: lazyPage(() => import('@/features/settings/pages/ContractKindsPage'), 'ContractKindsPage'),
  VehicleTypes: lazyPage(() => import('@/features/settings/pages/VehicleTypesPage'), 'VehicleTypesPage'),
  VisaTypes: lazyPage(() => import('@/features/settings/pages/VisaTypesPage'), 'VisaTypesPage'),
  VisaExemptions: lazyPage(
    () => import('@/features/settings/pages/VisaExemptionsPage'),
    'VisaExemptionsPage',
  ),
  FeedbackSettings: lazyPage(
    () => import('@/features/settings/pages/FeedbackSettingsPage'),
    'FeedbackSettingsPage',
  ),
  Users: lazyPage(() => import('@/features/admin/pages/UsersPage'), 'UsersPage'),
  RolesPermissions: lazyPage(
    () => import('@/features/admin/pages/RolesPermissionsPage'),
    'RolesPermissionsPage',
  ),
  Regions: lazyPage(() => import('@/features/admin/pages/RegionsPage'), 'RegionsPage'),
  AuditLog: lazyPage(() => import('@/features/admin/pages/AuditLogPage'), 'AuditLogPage'),
};
