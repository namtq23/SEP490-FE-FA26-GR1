import type { Permission } from '@/lib/permissions';
import type { Role } from '@/types/common';

/** Nút mở thẳng màn liên quan; chỉ hiện khi người xem có quyền `perm`. */
export interface HelpLink {
  label: string;
  to: string;
  perm: Permission;
}

export interface HelpStep {
  title: string;
  detail: string;
  link?: HelpLink;
}

export interface RoleGuide {
  role: Role;
  /** Câu tóm tắt việc chính của vai trò. */
  summary: string;
  steps: HelpStep[];
}

/** Luồng chính của hệ thống: thu giá → duyệt (tuỳ chọn) → báo giá. */
export const FLOW = [
  {
    key: 'entry',
    title: 'Nhập giá',
    who: 'Nhân viên giá',
    detail: 'Nhập giá dịch vụ của nhà cung cấp theo hợp đồng và mùa.',
    roles: ['staff'] as Role[],
  },
  {
    key: 'approve',
    title: 'Duyệt giá',
    who: 'Quản lý',
    detail: 'Kiểm tra và duyệt bảng giá trước khi đưa vào Kho giá.',
    optional: true,
    roles: ['manager'] as Role[],
  },
  {
    key: 'quote',
    title: 'Lập báo giá',
    who: 'Sale',
    detail:
      'Tra giá đã duyệt và lập báo giá tour gửi khách. Sale cần duyệt thì gửi Trưởng BP Thị trường duyệt trước khi gửi.',
    roles: ['seller', 'sales_head'] as Role[],
  },
] as const;

export const ROLE_GUIDES: RoleGuide[] = [
  {
    role: 'staff',
    summary: 'Bạn nhập và cập nhật giá dịch vụ của nhà cung cấp thuộc bộ phận mình.',
    steps: [
      {
        title: 'Kiểm tra nhà cung cấp',
        detail:
          'Mở hồ sơ nhà cung cấp để xem thông tin liên hệ, hợp đồng và các dịch vụ đang có. Thiếu nhà cung cấp thì thêm mới trước khi nhập giá.',
        link: { label: 'Mở Nhà cung cấp', to: '/suppliers', perm: 'suppliers.view' },
      },
      {
        title: 'Tạo bảng giá',
        detail: 'Chọn nhà cung cấp, hợp đồng và mùa áp dụng. Mỗi bảng giá gắn với một hợp đồng và một mùa.',
        link: { label: 'Tạo bảng giá', to: '/price-sheets/new', perm: 'price_sheets.edit' },
      },
      {
        title: 'Nhập giá và lưu nháp',
        detail:
          'Điền giá vào từng ô của bảng. Bảng được lưu nháp, bạn có thể quay lại sửa trước khi gửi. Ô có cờ cảnh báo là giá lệch nhiều so với kỳ trước.',
        link: { label: 'Mở Bảng giá', to: '/price-sheets', perm: 'price_sheets.view' },
      },
      {
        title: 'Gửi duyệt',
        detail:
          'Khi đã nhập xong, gửi bảng giá cho Quản lý. Nếu bộ phận không bắt buộc duyệt, giá sẽ vào Kho giá ngay.',
      },
      {
        title: 'Theo dõi và sửa khi bị trả lại',
        detail:
          'Xem trạng thái bảng giá ở Việc của tôi. Bảng bị trả lại có kèm lý do: sửa theo góp ý rồi gửi lại.',
        link: { label: 'Mở Việc của tôi', to: '/', perm: 'my_work.view' },
      },
    ],
  },
  {
    role: 'manager',
    summary: 'Bạn duyệt giá của bộ phận và thiết lập quy tắc giá dùng khi lập báo giá.',
    steps: [
      {
        title: 'Xem việc đang chờ',
        detail: 'Việc của tôi tổng hợp bảng giá chờ duyệt và các việc cần xử lý trong bộ phận.',
        link: { label: 'Mở Việc của tôi', to: '/', perm: 'my_work.view' },
      },
      {
        title: 'Duyệt hoặc trả lại bảng giá',
        detail:
          'Mở bảng giá trong hàng đợi, xem các ô có cờ lệch giá. Duyệt để đưa giá vào Kho giá, hoặc trả lại kèm lý do để nhân viên sửa.',
        link: { label: 'Mở Duyệt giá', to: '/approvals', perm: 'approvals.view' },
      },
      {
        title: 'Thiết lập quy tắc giá',
        detail:
          'Tạo phụ thu (cuối tuần, lễ), giảm giá (đặt sớm), FOC đoàn, số đêm tối thiểu và markup theo phân khúc. Quy tắc tự áp vào báo giá khi đủ điều kiện.',
        link: { label: 'Mở Quy tắc giá', to: '/rules', perm: 'rules.view' },
      },
      {
        title: 'Kiểm tra Kho giá',
        detail: 'Kho giá chỉ chứa giá đã duyệt và đang hiệu lực. Đây là nguồn giá Sale dùng để báo giá.',
        link: { label: 'Mở Kho giá', to: '/rates', perm: 'rates.view' },
      },
    ],
  },
  {
    role: 'seller',
    summary: 'Bạn tra giá đã duyệt và lập báo giá tour theo lịch trình của khách.',
    steps: [
      {
        title: 'Tra giá trong Kho giá',
        detail:
          'Lọc theo loại dịch vụ, khu vực, ngày đi và phân khúc khách để xem giá đang hiệu lực. Có thể so sánh nhiều nhà cung cấp.',
        link: { label: 'Mở Kho giá', to: '/rates', perm: 'rates.view' },
      },
      {
        title: 'Tạo báo giá mới',
        detail: 'Nhập thông tin đoàn: đối tác đại lý, thị trường, ngày đi, số khách.',
        link: { label: 'Tạo báo giá', to: '/quotes/new', perm: 'quotes.edit' },
      },
      {
        title: 'Thêm dịch vụ theo lịch trình',
        detail:
          'Thêm khách sạn, nhà hàng, xe, vé tham quan cho từng ngày. Giá lấy từ Kho giá; phụ thu và giảm giá theo quy tắc được tự cộng vào. Visa xử lý ở bước đoàn khách.',
      },
      {
        title: 'So sánh phương án và gửi khách',
        detail: 'Tạo nhiều phương án để so sánh tổng giá, rồi xuất bản in gửi khách.',
        link: { label: 'Mở Báo giá', to: '/quotes', perm: 'quotes.view' },
      },
    ],
  },
  {
    role: 'sales_head',
    summary:
      'Bạn duyệt báo giá của sale, phân công sale phụ trách từng mã khách và chuyển giao mã khách khi sale nghỉ việc. Bạn xem được mọi báo giá đã gửi nhưng không lập hay sửa báo giá thay sale.',
    steps: [
      {
        title: 'Xem việc trong ngày',
        detail:
          'Việc của tôi cho biết số báo giá chờ duyệt, số mã khách chưa có sale phụ trách và mỗi sale đang giữ bao nhiêu mã khách.',
        link: { label: 'Mở Việc của tôi', to: '/', perm: 'my_work.view' },
      },
      {
        title: 'Duyệt báo giá',
        detail:
          'Mở báo giá trong mục "Báo giá chờ bạn duyệt", kiểm tra giá và lãi gộp rồi bấm Duyệt hoặc Trả về. Trả về bắt buộc ghi lý do để sale sửa. Nháp sale chưa gửi duyệt thì bạn không thấy.',
        link: { label: 'Mở Báo giá', to: '/quotes', perm: 'quotes.view' },
      },
      {
        title: 'Phân công mã khách mới',
        detail:
          'Ở Đối tác đại lý, lọc "Chưa phân công", mở từng mã rồi bấm "Gán sale phụ trách". Chỉ sale phụ trách mới lập được yêu cầu tour và báo giá cho mã đó, nên hai sale không thể báo giá trùng một khách. Mã do sale tự tạo thì sale đó tự phụ trách.',
        link: { label: 'Mở mã chưa phân công', to: '/partners?owner=unassigned', perm: 'quotes.view' },
      },
      {
        title: 'Chuyển mã khách giữa các sale',
        detail:
          'Chia lại một khách: mở mã khách → "Chuyển sale phụ trách", nhập lý do. Sale nghỉ việc: ở Việc của tôi, khối "Mã khách theo sale" → "Chuyển toàn bộ". Sale mới tiếp quản mọi yêu cầu tour và báo giá của mã đó; sale cũ không còn thấy chúng. Lịch sử phụ trách ghi lại mọi lần chuyển.',
        link: { label: 'Mở Đối tác đại lý', to: '/partners', perm: 'quotes.view' },
      },
      {
        title: 'Báo Quản trị ngưng tài khoản',
        detail:
          'Chỉ khi sale nghỉ việc đã không còn mã khách nào, Quản trị mới ngưng hoạt động được tài khoản đó. Còn mã thì hệ thống chặn và nhắc chuyển giao trước.',
      },
      {
        title: 'Tra Kho giá',
        detail: 'Xem giá đang hiệu lực của mọi bộ phận để đối chiếu khi duyệt (chỉ đọc).',
        link: { label: 'Mở Kho giá', to: '/rates', perm: 'rates.view' },
      },
    ],
  },
  {
    role: 'department_head',
    summary: 'Bạn theo dõi toàn công ty và duyệt các quy tắc giá dùng chung.',
    steps: [
      {
        title: 'Xem báo cáo',
        detail: 'Theo dõi tình hình nhập giá, duyệt giá và báo giá của các bộ phận.',
        link: { label: 'Mở Báo cáo', to: '/reports', perm: 'reports.view' },
      },
      {
        title: 'Duyệt quy tắc dùng chung',
        detail:
          'Quy tắc áp dụng cho nhiều bộ phận do Quản lý đề xuất; bạn xem ví dụ tính giá rồi duyệt hoặc từ chối.',
        link: { label: 'Mở Quy tắc dùng chung', to: '/rules/shared', perm: 'shared_rules.view' },
      },
      {
        title: 'Tra Kho giá',
        detail: 'Xem giá đang hiệu lực của mọi bộ phận (chỉ đọc).',
        link: { label: 'Mở Kho giá', to: '/rates', perm: 'rates.view' },
      },
    ],
  },
  {
    role: 'admin',
    summary: 'Bạn quản lý tài khoản, phân quyền và danh mục nền của hệ thống.',
    steps: [
      {
        title: 'Tạo tài khoản nhân viên',
        detail: 'Thêm người dùng, gán vai trò và bộ phận. Có thể khoá tài khoản khi nhân viên nghỉ.',
        link: { label: 'Mở Người dùng', to: '/admin/users', perm: 'admin.view' },
      },
      {
        title: 'Phân quyền',
        detail: 'Điều chỉnh quyền của từng vai trò theo khu vực chức năng.',
        link: { label: 'Mở Vai trò & quyền', to: '/admin/roles', perm: 'admin.view' },
      },
      {
        title: 'Cấu hình danh mục',
        detail: 'Mùa, phân khúc thị trường, hạng sao, loại hợp đồng, loại xe, loại visa.',
        link: { label: 'Mở Cấu hình', to: '/settings/seasons', perm: 'catalog.view' },
      },
      {
        title: 'Xem nhật ký thao tác',
        detail: 'Mọi thao tác ghi dữ liệu đều được lưu: ai sửa gì, lúc nào.',
        link: { label: 'Mở Nhật ký', to: '/admin/audit-log', perm: 'audit.view' },
      },
    ],
  },
];

/** Câu hỏi thường gặp. Chỉ hiện cho `roles` (bỏ trống = mọi vai trò) để không lộ nghiệp vụ của vai trò khác. */
export const FAQ: { q: string; a: string; roles?: Role[] }[] = [
  {
    q: 'Vì sao giá tôi vừa nhập chưa thấy trong Kho giá?',
    roles: ['staff', 'manager'],
    a: 'Kho giá chỉ hiện giá đã duyệt và còn hiệu lực. Kiểm tra bảng giá đã được gửi và duyệt chưa, ngày tra có nằm trong mùa của bảng giá không, và giá có đang bị ẩn không.',
  },
  {
    q: 'Bảng giá bị trả lại thì làm gì?',
    roles: ['staff', 'manager'],
    a: 'Mở bảng giá, đọc lý do Quản lý ghi kèm, sửa các ô liên quan rồi gửi duyệt lại. Lịch sử các lần gửi và trả lại được giữ trong bảng giá.',
  },
  {
    q: 'Phụ thu, Giảm giá và Markup khác nhau thế nào?',
    roles: ['manager', 'seller', 'department_head', 'sales_head'],
    a: 'Phụ thu cộng thêm vào giá dịch vụ khi đủ điều kiện (ví dụ đêm thứ 7). Giảm giá trừ bớt (ví dụ đặt sớm). Markup là phần lợi nhuận BBK cộng lên giá vốn khi báo cho khách, thường khác nhau theo phân khúc thị trường.',
  },
  {
    q: 'Vì sao tôi không thấy mã khách hay yêu cầu tour của sale khác?',
    roles: ['seller', 'sales_head'],
    a: 'Mỗi mã khách do một sale phụ trách, và sale chỉ thấy mã khách, yêu cầu tour của mình. Nhờ vậy hai sale không báo giá trùng cho cùng một khách. Báo giá cũng vậy: sale không thấy báo giá của nhau, kể cả bản đã chốt. Cần làm thay cho mã của người khác thì nhờ Trưởng BP Thị trường chuyển mã khách cho bạn.',
  },
  {
    q: 'Ai duyệt báo giá trước khi gửi khách?',
    roles: ['seller', 'sales_head', 'department_head'],
    a: 'Trưởng BP Thị trường. Sale có quyền gửi thẳng thì không cần duyệt; Quản trị bớt quyền này cho sale nào thì báo giá của sale đó phải được Trưởng BP Thị trường duyệt trước khi gửi.',
  },
  {
    q: 'Vì sao tôi không thấy một số mục trên menu?',
    a: 'Menu chỉ hiện các màn bạn có quyền mở, theo vai trò và bộ phận của bạn. Cần thêm quyền thì liên hệ Quản trị hệ thống.',
  },
  {
    q: 'Quy tắc giá có tự áp vào báo giá không?',
    roles: ['manager', 'seller', 'department_head'],
    a: 'Có. Khi thêm dịch vụ vào báo giá, các quy tắc đang bật và đủ điều kiện (ngày, phân khúc, hạng sao, số khách…) được tự áp và hiện thành dòng điều chỉnh riêng để bạn kiểm tra.',
  },
  {
    q: 'Đổi mùa hoặc phân khúc thị trường ở đâu?',
    roles: ['admin', 'manager'],
    a: 'Trong Cấu hình (Mùa, Phân khúc thị trường). Mục này chỉ người có quyền danh mục mới mở được.',
  },
];

/** Phím tắt gợi ý; mục có `perm` chỉ hiện khi người xem mở được màn đó. */
export const SHORTCUT_TIPS: { keys: string[]; label: string; perm?: Permission }[] = [
  { keys: ['⌘', 'K'], label: 'Đi nhanh tới trang' },
  { keys: ['g', 'h'], label: 'Về Việc của tôi', perm: 'my_work.view' },
  { keys: ['g', 'b'], label: 'Mở Bảng giá', perm: 'price_sheets.view' },
  { keys: ['g', 'q'], label: 'Mở Báo giá', perm: 'quotes.view' },
  { keys: ['?'], label: 'Xem toàn bộ phím tắt' },
];
