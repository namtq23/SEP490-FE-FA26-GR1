import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatDate, formatDateRange, formatDateTime } from '@/lib/format';
import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { RETURN_REASON_LABELS } from '../services/price-sheet.types';

interface SheetStatusBannerProps {
  detail: PriceSheetDetail;
  /** Có quyền sửa loại dịch vụ này (khác "ngoài bộ phận — chỉ xem"). */
  canEdit: boolean;
  /** Duyệt được bộ phận của bảng → banner Chờ duyệt mở thẳng Màn duyệt. */
  canApprove: boolean;
  /** Gửi là có hiệu lực luôn (quyền price_sheet.submit_direct). */
  submitDirect: boolean;
  /** Người dùng là Nhân viên giá/Quản lý bộ phận khác. */
  outOfDepartment: boolean;
  flaggedLabels: string[];
  onJumpFlagged: () => void;
  onNewVersion: () => void;
  onOpenContract: () => void;
  busy?: boolean;
}

/** Một banner mỗi trang, ưu tiên danger > warning > info > success (EXPERIENCE › State Patterns). */
export function SheetStatusBanner(p: SheetStatusBannerProps) {
  const { sheet, contract, people } = p.detail;
  const dept = DEPARTMENT_LABELS[departmentOfServiceType(sheet.serviceType)];
  const editable = sheet.status === 'draft' || sheet.status === 'returned';

  if (sheet.status === 'returned' && sheet.returnInfo) {
    const r = sheet.returnInfo;
    const where = p.flaggedLabels.length
      ? ` (${p.flaggedLabels.slice(0, 2).join(', ')}${p.flaggedLabels.length > 2 ? '…' : ''})`
      : '';
    return (
      <Banner
        variant="danger"
        title={`Bị trả về: ${RETURN_REASON_LABELS[r.reason].toLowerCase()}${where} — ${people[r.by] ?? ''}, ${formatDateTime(r.at)}`}
        detail={`${r.note} Sửa xong → "Gửi duyệt lại".`}
        action={
          r.flaggedCellIds.length > 0 && (
            <Button variant="outline" size="sm" onClick={p.onJumpFlagged}>
              Xem ô bị gắn ({r.flaggedCellIds.length})
            </Button>
          )
        }
      />
    );
  }
  if (editable && contract.status === 'expired')
    return (
      <Banner
        variant="danger"
        title={`HĐ ${contract.code} đã hết hạn — chưa gửi duyệt được`}
        detail="Vẫn lưu nháp được. Gia hạn hoặc thêm HĐ mới ở hồ sơ nhà cung cấp."
      />
    );
  if (sheet.status === 'pending')
    return (
      <Banner
        variant="warning"
        title={`Chờ duyệt — hàng đợi ${dept} · gửi ${sheet.submittedAt ? formatDateTime(sheet.submittedAt) : ''}`}
        detail={
          p.canApprove
            ? 'Ô đang khoá ở trình nhập. Duyệt hoặc trả về ở Màn duyệt.'
            : 'Ô đang khoá cho tới khi được duyệt hoặc trả về.'
        }
        action={
          p.canApprove && (
            <Button size="sm" asChild>
              <Link to={`/approvals/${sheet.id}`}>
                Mở màn duyệt <ArrowRight aria-hidden />
              </Link>
            </Button>
          )
        }
      />
    );
  if (editable && contract.status === 'negotiating')
    return (
      <Banner
        variant="warning"
        title={`HĐ ${contract.code} đang đàm phán — chưa gửi duyệt được`}
        detail="Vẫn lưu nháp được. Gửi duyệt khi HĐ chuyển sang Hiệu lực."
        action={
          <Button variant="outline" size="sm" onClick={p.onOpenContract}>
            Mở hợp đồng
          </Button>
        }
      />
    );
  if (editable && p.canEdit && !p.submitDirect)
    return (
      <Banner
        variant="info"
        title={`Bảng giá cần Quản lý ${dept} duyệt trước khi áp dụng`}
        detail="Tài khoản của bạn chưa được gửi thẳng. Bấm “Gửi duyệt” — Quản lý duyệt xong thì bảng giá mới có hiệu lực."
      />
    );
  if (sheet.status === 'expired')
    return (
      <Banner
        variant="info"
        title={`Hết hiệu lực từ ${sheet.effectiveTo ? formatDate(addDays(sheet.effectiveTo, 1)) : ''} — chỉ xem`}
        action={
          p.canEdit && (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/price-sheets/new?supplierId=${sheet.supplierId}`}>Sao chép sang mùa khác</Link>
            </Button>
          )
        }
      />
    );
  if (p.outOfDepartment) return <Banner variant="info" title={`Thuộc bộ phận ${dept} — chỉ xem`} />;
  if (sheet.status === 'approved')
    return (
      <Banner
        variant="success"
        title={`Đã duyệt — hiệu lực ${sheet.effectiveFrom && sheet.effectiveTo ? formatDateRange(sheet.effectiveFrom, sheet.effectiveTo) : ''} · ${people[sheet.approvedBy ?? ''] ?? ''}`}
        detail={sheet.approvalNote}
        action={
          p.canEdit && (
            <Button variant="outline" size="sm" disabled={p.busy} onClick={p.onNewVersion}>
              Tạo phiên bản mới
            </Button>
          )
        }
      />
    );
  return null;
}
