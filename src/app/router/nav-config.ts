import {
  type LucideIcon,
  BarChart3,
  Building2,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Map,
  Scale,
  Settings,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import type { Permission } from '@/lib/permissions';
import {
  isGroupSeller,
  isVisaTransport,
  type OperationsAudience,
} from '@/features/group-operations/role-access';

type CanFn = (permission: Permission) => boolean;

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Đích theo quyền. */
  to: (can: CanFn) => string;
  /** Hiện khi có ít nhất quyền R ở khu vực. */
  visible: (can: CanFn, user?: OperationsAudience | null) => boolean;
  /** Tiền tố đường dẫn được coi là "đang chọn". */
  match: string[];
  /** Phím tắt chuỗi `g x`. */
  shortcut?: string;
}

export interface NavGroup {
  /** Khoá dịch tên nhóm (t.nav.groups). */
  key: 'work' | 'data' | 'sales' | 'system';
  label: string;
  items: NavItem[];
}

/**
 * Điều hướng theo công việc (EXPERIENCE › Information Architecture). Mục chỉ hiện khi `can(...)`;
 * vì vậy menu không bao giờ dẫn tới trang 403.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'work',
    label: 'Công việc',
    items: [
      {
        key: 'my-work',
        label: 'Việc của tôi',
        icon: LayoutDashboard,
        to: () => '/',
        visible: (c) => c('my_work.view'),
        match: ['/'],
        shortcut: 'h',
      },
      {
        key: 'customer-groups',
        label: 'Đoàn khách',
        icon: UsersRound,
        to: () => '/customer-groups',
        visible: (c, user) => isGroupSeller(user) && c('quotes.edit'),
        match: ['/customer-groups'],
      },
      {
        key: 'visa-transport',
        label: 'Yêu cầu Visa',
        icon: ClipboardList,
        to: () => '/visa-transport',
        visible: (c, user) => isVisaTransport(user) && (c('price_sheets.edit') || c('rates.view')),
        match: ['/visa-transport'],
      },
    ],
  },
  {
    key: 'data',
    label: 'Dữ liệu giá',
    items: [
      {
        key: 'suppliers',
        label: 'Nhà cung cấp',
        icon: Building2,
        to: () => '/suppliers',
        visible: (c) => c('suppliers.view'),
        match: ['/suppliers'],
        shortcut: 'n',
      },
      {
        key: 'price-sheets',
        label: 'Bảng giá',
        icon: FileSpreadsheet,
        to: () => '/price-sheets',
        visible: (c) => c('price_sheets.view'),
        match: ['/price-sheets'],
        shortcut: 'b',
      },
      {
        key: 'approvals',
        label: 'Duyệt giá',
        icon: ClipboardCheck,
        to: () => '/approvals',
        visible: (c) => c('approvals.view'),
        match: ['/approvals'],
      },
      {
        key: 'rates',
        label: 'Kho giá',
        icon: Database,
        to: () => '/rates',
        visible: (c) => c('rates.view'),
        match: ['/rates'],
        shortcut: 'k',
      },
    ],
  },
  {
    key: 'sales',
    label: 'Bán hàng',
    items: [
      {
        key: 'partners',
        label: 'Đối tác đại lý',
        icon: UsersRound,
        to: () => '/partners',
        visible: (c) => c('quotes.view') || c('rates.view') || c('admin.view'),
        match: ['/partners'],
      },
      {
        key: 'tour-requests',
        label: 'Yêu cầu tour',
        icon: ClipboardList,
        to: () => '/tour-requests',
        visible: (c) => c('quotes.view'),
        match: ['/tour-requests'],
      },
      {
        key: 'tours',
        label: 'Chương trình tour',
        icon: Map,
        to: () => '/tours',
        visible: (c) => c('quotes.view') || c('tours.moderate'),
        match: ['/tours'],
      },
      {
        key: 'quotes',
        label: 'Báo giá',
        icon: FileText,
        to: () => '/quotes',
        visible: (c) => c('quotes.view'),
        match: ['/quotes'],
        shortcut: 'q',
      },
      {
        key: 'rules',
        label: 'Quy tắc giá',
        icon: Scale,
        to: (c) => (c('rules.view') ? '/rules' : '/rules/shared'),
        visible: (c) => c('rules.view') || c('shared_rules.view'),
        match: ['/rules'],
      },
      {
        key: 'reports',
        label: 'Báo cáo',
        icon: BarChart3,
        to: () => '/reports',
        visible: (c) => c('reports.view'),
        match: ['/reports'],
      },
    ],
  },
  {
    key: 'system',
    label: 'Hệ thống',
    items: [
      {
        key: 'settings',
        label: 'Cấu hình',
        icon: Settings,
        // Ai cũng vào được (tab Hình nền); danh mục nền chỉ khi có catalog.view.
        to: (c) => (c('catalog.view') ? '/settings/seasons' : '/settings/backdrop'),
        visible: () => true,
        match: ['/settings'],
      },
      {
        key: 'admin',
        label: 'Quản trị',
        icon: ShieldCheck,
        to: () => '/admin/users',
        visible: (c) => c('admin.view'),
        match: ['/admin'],
      },
      {
        key: 'help',
        label: 'Trợ giúp',
        icon: CircleHelp,
        to: () => '/help',
        visible: () => true,
        match: ['/help'],
      },
    ],
  },
];

export function isNavActive(item: NavItem, pathname: string): boolean {
  return item.match.some((m) =>
    m === '/' ? pathname === '/' : pathname === m || pathname.startsWith(`${m}/`),
  );
}

/** Nhóm/mục hiển thị cho người dùng hiện tại. */
export function visibleNav(can: CanFn, user?: OperationsAudience | null): NavGroup[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.visible(can, user)) })).filter(
    (g) => g.items.length > 0,
  );
}
