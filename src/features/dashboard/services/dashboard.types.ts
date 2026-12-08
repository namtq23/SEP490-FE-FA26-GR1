import type { KpiUnit } from '@/components/common/KpiCard';
import type { StatusOf } from '@/components/common/StatusBadge';
import type { Department, Id, ISODate, ISODateTime, Paginated } from '@/types/common';
import type { SharedRuleStatus } from '@/features/rules/services/rule.types';

/** Mức khẩn của thẻ việc: danger = bị trả/quá hạn · warning = sắp hạn/chờ · normal. */
export type TaskUrgency = 'danger' | 'warning' | 'normal';

export type TaskKind =
  | 'sheet_returned'
  | 'sheet_draft'
  | 'contract_missing_sheet'
  | 'survey_draft'
  | 'approval_pending'
  | 'survey_to_review'
  | 'shared_rule_pending'
  | 'quote_draft'
  | 'quote_waiting'
  | 'quote_pending_price'
  | 'quote_rule_alert'
  | 'tour_owner_inactive'
  | 'user_locked'
  | 'user_never_logged_in';

/** Nhãn trạng thái trên thẻ (đối tượng, trạng thái) — vẽ bằng StatusBadge. */
export type TaskStatusRef =
  | { entity: 'priceSheet'; status: StatusOf<'priceSheet'> }
  | { entity: 'quotation'; status: StatusOf<'quotation'> }
  | { entity: 'sharedRule'; status: StatusOf<'sharedRule'> }
  | { entity: 'survey'; status: StatusOf<'survey'> };

export interface TaskAction {
  label: string;
  /** Liên kết sâu tới đúng màn xử lý. */
  to: string;
}

export interface TaskItem {
  id: Id;
  kind: TaskKind;
  title: string;
  /** Mã chứng từ (mono), vd "BG-2026-0142", "FUR-2026-07". */
  code?: string;
  status?: TaskStatusRef;
  /** Lý do / ngữ cảnh, vd "Bị trả về: thiếu phụ thu — Lê Minh, 14:20". */
  reason: string;
  /** Dòng cảnh báo gold, vd "Lãi gộp 11,9% — dưới sàn 12% · cần +0,46 US$/pax". */
  warning?: string;
  /** Tiến độ nhập ô (bảng giá nháp). */
  progress?: { filled: number; total: number };
  urgency: TaskUrgency;
  action: TaskAction;
  /** Báo giá Đã gửi: nút "Xác nhận" ngay trên thẻ. */
  confirmQuote?: { id: Id; code: string; partnerName: string };
  at?: ISODateTime;
}

/** Định dạng số của thẻ KPI (cùng `KpiUnit` của `KpiCard`). */
export type MetricFormat = KpiUnit;

/** Thẻ KPI của Việc của tôi. Bấm → màn đích lọc sẵn (qua URL). */
export interface WorkKpi {
  key: string;
  label: string;
  /** null = chưa có số trong kỳ. */
  value: number | null;
  format: MetricFormat;
  /** Đơn vị chữ sau số, vd "bảng giá". */
  suffix?: string;
  previous?: number | null;
  /** Chiều tốt của chênh lệch (thời gian duyệt: giảm là tốt). */
  better?: 'up' | 'down';
  /** Chú thích thay cho chênh lệch, vd "≤ 30 ngày", "mục tiêu 90%". */
  note?: string;
  link?: string;
}

export interface CoverageRow {
  regionId: Id;
  regionName: string;
  approved: number;
  total: number;
  pct: number;
}

export interface CoverageView {
  seasonId: Id;
  seasonName: string;
  /** "Lưu trú" / "mọi bộ phận". */
  scopeLabel: string;
  targetPct: number;
  rows: CoverageRow[];
  approved: number;
  total: number;
  pct: number;
}

export interface DepartureRow {
  id: Id;
  code: string;
  partnerName: string;
  departureDate: ISODate;
  daysLeft: number;
  pax: number;
  groupFoc: number;
  pricePerPaxUsd: number | null;
  link: string;
}

export interface ExpiringContractRow {
  id: Id;
  supplierName: string;
  code: string;
  validTo: ISODate;
  daysLeft: number;
  link: string;
}

export interface SharedRuleRow {
  id: Id;
  name: string;
  status: SharedRuleStatus;
  note: string;
  link: string;
}

export interface MarkupAlert {
  segmentId: Id;
  segmentName: string;
  actualPct: number;
  minPct: number;
  maxPct: number;
  quotesCount: number;
}

export interface DeptQueueCount {
  department: Department;
  label: string;
  count: number;
  link: string;
}

export interface MonthlyPoint {
  /** yyyy-MM */
  month: string;
  /** "T10/2026" */
  label: string;
  revenueUsd: number;
  /** null khi tháng không có doanh thu. */
  marginPct: number | null;
}

interface WorkBase {
  /** Dòng phụ dưới lời chào, vd "2 việc cần xử lý", "Bộ phận Lưu trú", "toàn công ty". */
  subtitle: string;
  kpis: WorkKpi[];
}

export interface SellerWork extends WorkBase {
  role: 'seller';
  todo: TaskItem[];
  departures: DepartureRow[];
  departuresLink: string;
  queues?: {
    drafts: { tasks: TaskItem[]; meta: Paginated<TaskItem>['meta'] };
    waiting: { tasks: TaskItem[]; meta: Paginated<TaskItem>['meta'] };
    pendingPrices?: { tasks: TaskItem[]; meta: Paginated<TaskItem>['meta'] };
    ruleAlerts?: { tasks: TaskItem[]; meta: Paginated<TaskItem>['meta'] };
  };
  monthlyFinance?: {
    from: string;
    to: string;
    confirmedCount: number;
    currencies: {
      currencyCode: string;
      revenue: number;
      cost: number;
      grossProfit: number;
      marginPct: number | null;
      quotationCount: number;
    }[];
  };
  reminders?: { expiredOffers: number; expiringOffers: number; overdueDrafts: number; departingSoon: number };
}

export interface StaffWork extends WorkBase {
  role: 'staff';
  todo: TaskItem[];
  missing: TaskItem[];
  coverage: CoverageView | null;
}

export interface ManagerWork extends WorkBase {
  role: 'manager';
  departmentLabel: string;
  queue: TaskItem[];
  reviews: TaskItem[];
  expiring: ExpiringContractRow[];
  sharedRules: SharedRuleRow[];
  markupAlerts: MarkupAlert[];
}

export interface HeadWork extends WorkBase {
  role: 'department_head';
  periodLabel: string;
  sharedRules: TaskItem[];
  pendingByDept: DeptQueueCount[];
  monthly: MonthlyPoint[];
  /** Sàn lãi gộp (quy tắc dùng chung đã duyệt) — đường nét đứt trên biểu đồ. */
  marginFloorPct: number | null;
  coverage: CoverageView | null;
}

/** Quản trị: việc về tài khoản và tour dùng chung (không lập báo giá/tour). */
export interface AdminWork extends WorkBase {
  role: 'admin';
  todo: TaskItem[];
}

/** Sale đang hoạt động và số mã khách đang phụ trách (bảng phân bổ của Trưởng BP Thị trường). */
export interface SalesOwnerLoad {
  id: number;
  employeeCode: string;
  fullName: string;
  partnerCount: number;
}

/**
 * Trưởng BP Thị trường (specs/truong-bp-sale §9): duyệt báo giá, phân công mã khách chưa có sale,
 * xem phân bổ mã khách theo sale và chuyển hàng loạt khi sale nghỉ việc.
 */
export interface SalesHeadWork extends WorkBase {
  role: 'sales_head';
  unassignedCount: number;
  sales: SalesOwnerLoad[];
}

/** "Việc của tôi" (CAP-2) — một dashboard, nội dung theo vai trò. */
export type MyWork =
  SellerWork | StaffWork | ManagerWork | HeadWork | SalesHeadWork | AdminWork | { role: 'none' };
