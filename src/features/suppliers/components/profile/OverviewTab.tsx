import type { SurveyRow } from '@/features/surveys/services/survey.service';
import type { SupplierAccess } from '../../hooks/use-supplier-access';
import type { SupplierProfile } from '../../services/supplier-view.types';
import { SUPPLIERS_API } from '../../utils/api-mode';
import type { SeasonSheetRow } from '../../utils/profile-views';
import { CurrentContractCard, ServiceSummaryCard } from './OverviewMain';
import { InfoCard, LatestSurveyCard, PrimaryContactsCard } from './OverviewSide';
import { SeasonSheetsCard } from './SeasonSheetsCard';

interface OverviewTabProps {
  profile: SupplierProfile;
  access: SupplierAccess;
  seasonRows: SeasonSheetRow[];
  surveys: SurveyRow[];
  onAddContract: () => void;
}

/** Tab Tổng quan (S07): HĐ hiện hành, dịch vụ + giá NET, bảng giá theo mùa | thông tin, liên hệ, khảo sát gần nhất. */
export function OverviewTab({ profile, access, seasonRows, surveys, onAddContract }: OverviewTabProps) {
  const hotel = profile.supplier.type === 'hotel';
  return (
    <div className="grid items-start gap-section-gap xl:grid-cols-3">
      <div className="flex flex-col gap-4 xl:col-span-2">
        <CurrentContractCard profile={profile} onAdd={access.canEdit ? onAddContract : undefined} />
        <ServiceSummaryCard profile={profile} />
        {/* API thật: bảng giá/duyệt giá thuộc phần giá (BE-PRC), chưa có ở BE → ẩn. */}
        {!SUPPLIERS_API && (
          <SeasonSheetsCard rows={seasonRows} supplierId={profile.supplier.id} canSheets={access.canSheets} />
        )}
      </div>
      <div className="flex flex-col gap-4">
        <InfoCard profile={profile} />
        <PrimaryContactsCard profile={profile} />
        {hotel && <LatestSurveyCard supplierId={profile.supplier.id} surveys={surveys} />}
      </div>
    </div>
  );
}
