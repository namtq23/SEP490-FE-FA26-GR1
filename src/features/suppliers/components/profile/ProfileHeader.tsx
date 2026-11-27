import { CirclePause, CirclePlay, Lock, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { DestinationArt } from '@/components/common/DestinationArt';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AskDocumentsButton } from '@/features/ai-qa';
import { lastPlaceIn } from '@/lib/places';
import type { SupplierAccess } from '../../hooks/use-supplier-access';
import type { SupplierProfile } from '../../services/supplier-view.types';
import { contractBadgeSuffix } from '../../utils/contract-status';
import { SupplierTypeLabel } from '../list/SupplierTypeIcon';
import { formatDate } from '@/lib/format';

interface ProfileHeaderProps {
  profile: SupplierProfile;
  access: SupplierAccess;
  onEdit: () => void;
  /** Mở hộp xác nhận xoá NCC (chỉ hiện khi có quyền xoá). */
  onDelete: () => void;
  /** Ngừng (mở hộp xác nhận) hoặc dùng lại NCC — chỉ hiện khi có quyền sửa NCC. */
  onToggleStatus: () => void;
  /** Đang đổi trạng thái (khoá nút). */
  statusPending?: boolean;
  /** Liên kết "Tạo bảng giá" (null khi chưa có HĐ dùng được). */
  newSheetLink: string | null;
}

/** Dải điểm đến (chỉ khách sạn) + đầu hồ sơ: tên, loại, hạng sao, khu vực, HĐ hiện hành; Xoá · Ngừng · Sửa · Tạo bảng giá. */
export function ProfileHeader({
  profile,
  access,
  onEdit,
  onDelete,
  onToggleStatus,
  statusPending,
  newSheetLink,
}: ProfileHeaderProps) {
  const { supplier, currentContract } = profile;
  const art = lastPlaceIn(profile.regionName)?.art ?? 'generic';
  return (
    <div className="flex flex-col gap-4">
      {supplier.type === 'hotel' && (
        <div className="destination-band -mx-page-x -mt-6 border-b border-rule px-page-x">
          <span className="font-serif text-section text-ink">{profile.regionName}</span>
          <span className="truncate text-caption text-ink-3">{supplier.address}</span>
          <DestinationArt art={art} className="h-12 w-60" />
        </div>
      )}
      <header className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-title text-ink">{supplier.name}</h1>
            {supplier.status === 'inactive' && <StatusBadge entity="supplier" status="inactive" />}
            <Badge variant="outline" className="gap-1 border-rule-strong text-ink-2">
              <SupplierTypeLabel type={supplier.type} />
            </Badge>
            {profile.starTierName && (
              <Badge variant="outline" className="gap-1 border-rule-strong text-ink-2">
                <Star aria-hidden className="text-ink-3" />
                {profile.starTierName}
              </Badge>
            )}
            <Badge variant="outline" className="gap-1 border-rule-strong text-ink-2">
              <MapPin aria-hidden className="text-ink-3" />
              {profile.regionName}
            </Badge>
            {currentContract && (
              <StatusBadge
                entity="contract"
                status={currentContract.status}
                suffix={contractBadgeSuffix(currentContract)}
              />
            )}
          </div>
          <p className="mt-1.5 text-caption text-ink-3">
            Mã NCC <span className="font-mono text-mono text-ink-2">{supplier.code}</span>
            {currentContract && (
              <>
                {' · HĐ hiện hành '}
                <span className="font-mono text-mono text-ink-2">{currentContract.code}</span>
              </>
            )}
            {` · cập nhật ${formatDate(profile.lastActivityAt)}`}
            {profile.createdByName && ` · tạo bởi ${profile.createdByName}`}
          </p>
          {access.readOnlyNote && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-caption text-ink-2">
              <Lock aria-hidden className="size-3.5 text-ink-3" />
              {access.readOnlyNote}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <AskDocumentsButton
            size="default"
            scope={{ supplierId: Number(supplier.id) }}
            chips={[{ key: 'supplierId', label: `NCC: ${supplier.name}` }]}
          />
          {access.canDelete && (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-wash hover:text-danger"
              onClick={onDelete}
            >
              <Trash2 aria-hidden />
              Xoá
            </Button>
          )}
          {access.canEdit && (
            <Button variant="ghost" onClick={onToggleStatus} disabled={statusPending}>
              {supplier.status === 'inactive' ? (
                <>
                  <CirclePlay aria-hidden />
                  Dùng lại
                </>
              ) : (
                <>
                  <CirclePause aria-hidden />
                  Ngừng
                </>
              )}
            </Button>
          )}
          {access.canEdit && (
            <Button variant="outline" onClick={onEdit}>
              <Pencil aria-hidden />
              Sửa thông tin
            </Button>
          )}
          {access.canSheets && newSheetLink && (
            <Button asChild>
              <Link to={newSheetLink}>
                <Plus aria-hidden />
                Tạo bảng giá
              </Link>
            </Button>
          )}
        </div>
      </header>
    </div>
  );
}
