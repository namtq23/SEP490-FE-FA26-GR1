import { ArrowDown, ArrowUp } from 'lucide-react';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatNumber } from '@/lib/format';
import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { SurveyRow } from '@/features/surveys/services/survey.service';
import type { SupplierProfile } from '../../services/supplier-view.types';
import { orderContacts } from '../../utils/profile-views';
import { ContactChannels } from './ContactChannels';
import { InfoRow, ProfileCard } from './ProfileCard';
import { TabLink } from './TabLink';

/** Thông tin chung: địa chỉ, hạng sao, phòng, giờ nhận/trả, bộ phận, MST, tên EN/中文. */
export function InfoCard({ profile }: { profile: SupplierProfile }) {
  const { supplier } = profile;
  return (
    <ProfileCard id="ov-info" title="Thông tin">
      <dl>
        <InfoRow label="Địa chỉ">{supplier.address}</InfoRow>
        {/* NCC ăn uống: địa chỉ nhà hàng (nơi phục vụ suất ăn) có thể khác địa chỉ trên hợp đồng. */}
        {profile.restaurant?.address && profile.restaurant.address !== supplier.address && (
          <InfoRow label="Địa chỉ nhà hàng">
            {profile.restaurant.address}
            {profile.restaurant.name !== supplier.name && (
              <span className="text-caption text-ink-3"> · {profile.restaurant.name}</span>
            )}
          </InfoRow>
        )}
        {profile.restaurant?.cuisineType && (
          <InfoRow label="Ẩm thực">{profile.restaurant.cuisineType}</InfoRow>
        )}
        {profile.starTierName && <InfoRow label="Hạng sao">{profile.starTierName}</InfoRow>}
        {supplier.hotel?.totalRooms && (
          <InfoRow label="Số phòng">{formatNumber(supplier.hotel.totalRooms)}</InfoRow>
        )}
        {supplier.hotel?.checkInTime && (
          <InfoRow label="Nhận / trả phòng">
            {supplier.hotel.checkInTime} / {supplier.hotel.checkOutTime ?? '—'}
          </InfoRow>
        )}
        <InfoRow label="Bộ phận phụ trách">
          {DEPARTMENT_LABELS[departmentOfServiceType(supplier.type)]}
        </InfoRow>
        {supplier.taxCode && <InfoRow label="Mã số thuế">{supplier.taxCode}</InfoRow>}
        {supplier.nameEn && <InfoRow label="Tên tiếng Anh">{supplier.nameEn}</InfoRow>}
        {supplier.nameZh && (
          <InfoRow label="Tên tiếng Trung">
            <span lang="zh">{supplier.nameZh}</span>
          </InfoRow>
        )}
        {supplier.note && <InfoRow label="Ghi chú">{supplier.note}</InfoRow>}
      </dl>
    </ProfileCard>
  );
}

/** Liên hệ chính (tối đa 2) với nút Gọi / Zalo / WeChat. */
export function PrimaryContactsCard({ profile }: { profile: SupplierProfile }) {
  const contacts = orderContacts(profile.supplier.contacts);
  return (
    <ProfileCard id="ov-contacts" title="Liên hệ chính">
      {contacts.length ? (
        <ul className="flex flex-col divide-y divide-rule">
          {contacts.slice(0, 2).map((c) => (
            <li key={c.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
              <span className="text-body font-semibold text-ink">{c.name}</span>
              <span className="text-caption text-ink-3">
                {[c.title, c.isPrimary ? 'liên hệ chính' : null].filter(Boolean).join(' · ')}
              </span>
              {c.phone && <span className="text-table text-ink tabular-nums">{c.phone}</span>}
              <ContactChannels contact={c} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-ink-3">Chưa có liên hệ.</p>
      )}
      <div className="mt-3">
        <TabLink tab="contacts">Xem tất cả liên hệ ({contacts.length})</TabLink>
      </div>
    </ProfileCard>
  );
}

/** Đánh giá / Khảo sát gần nhất: điểm /5, kết luận, ▲▼ so với lần trước. */
export function LatestSurveyCard({
  supplierId,
  surveys,
  supplierType,
}: {
  supplierId: string;
  surveys: SurveyRow[];
  supplierType?: string;
}) {
  const done = surveys.filter((s) => s.survey.status !== 'draft');
  const latest = done[0];
  const title = supplierType === 'hotel' ? 'Khảo sát gần nhất' : 'Đánh giá gần nhất';
  return (
    <ProfileCard id="ov-survey" title={title}>
      {latest && latest.score !== null ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <span className="font-serif text-figure text-ink tabular-nums">
              {formatNumber(latest.score, 2)}
              <span className="ml-1 font-sans text-caption text-ink-3">/5</span>
            </span>
            {latest.verdict && <StatusBadge entity="surveyVerdict" status={latest.verdict} />}
          </div>
          <span className="text-caption text-ink-2">
            {formatDate(latest.survey.surveyDate)} · {latest.surveyorName}
          </span>
          {latest.delta !== null && latest.delta !== 0 && (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-caption',
                latest.delta > 0 ? 'text-success' : 'text-danger',
              )}
            >
              {latest.delta > 0 ? (
                <ArrowUp aria-hidden className="size-3.5" />
              ) : (
                <ArrowDown aria-hidden className="size-3.5" />
              )}
              {latest.delta > 0 ? 'Tăng' : 'Giảm'} {formatNumber(Math.abs(latest.delta), 2)} so với lần trước
            </span>
          )}
          <div className="mt-2 flex items-center justify-between border-t border-rule pt-2 text-caption text-ink-3">
            <span>{done.length} lần đánh giá</span>
            <Link
              to={`/suppliers/${supplierId}/surveys/${latest.survey.id}`}
              className="text-table font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              Xem phiếu
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-caption text-ink-3">Chưa có đánh giá nào.</p>
          <TabLink tab="surveys">Mở tab Khảo sát & Đánh giá</TabLink>
        </div>
      )}
    </ProfileCard>
  );
}
