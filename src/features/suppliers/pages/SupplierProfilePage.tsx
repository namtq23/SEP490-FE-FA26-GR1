import { MarketInsightsTab } from '../components/profile/MarketInsightsTab';
import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { today } from '@/lib/clock';
import { USE_MOCK } from '@/lib/config';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { isNotFound } from '@/lib/query';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { usePriceSheets } from '@/features/price-sheets/hooks/use-price-sheets';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { SupplierSurveysTab } from '@/features/surveys/components/SupplierSurveysTab';
import { useSupplierSurveys } from '@/features/surveys/hooks/use-surveys';
import { ContactSheet } from '../components/contacts/ContactSheet';
import { ContactsTab } from '../components/contacts/ContactsTab';
import { ContractSheet } from '../components/contracts/ContractSheet';
import { ContractsTab } from '../components/contracts/ContractsTab';
import { OverviewTab } from '../components/profile/OverviewTab';
import { SupplierPricesTab } from '../components/profile/SupplierPricesTab';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { isProfileTab, type ProfileTab } from '../components/profile/profile-tabs';
import { ProfileTabs } from '../components/profile/ProfileTabs';
import { ServicesTab } from '../components/services/ServicesTab';
import { SheetsTab } from '../components/sheets/SheetsTab';
import { SupplierFormSheet } from '../components/SupplierForm/SupplierFormSheet';
import { useProfileSheet } from '../hooks/use-profile-sheet';
import { useSupplierAccess } from '../hooks/use-supplier-access';
import { useDeleteSupplier, useSetSupplierStatus, useSupplier } from '../hooks/use-suppliers';
import { SUPPLIERS_API } from '../utils/api-mode';
import { contractSelectable } from '../utils/contract-status';
import { seasonSheetRows } from '../utils/profile-views';

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Đang tải hồ sơ nhà cung cấp">
      <Skeleton className="h-8 w-96" />
      <Skeleton className="h-4 w-72" />
      <Skeleton className="h-10 w-full" />
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-80 xl:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

/** Hồ sơ NCC 360° (S07/S08): Tổng quan · Dịch vụ · Hợp đồng · Bảng giá · Khảo sát (KS) · Liên hệ. */
export function SupplierProfilePage() {
  const { supplierId } = useParams();
  const profile = useSupplier(supplierId);
  const data = profile.data;
  const isHotel = data?.supplier.type === 'hotel';
  const sheets = usePriceSheets({ supplierId });
  const surveys = useSupplierSurveys(isHotel ? supplierId : undefined);
  const seasons = useSeasons();
  const access = useSupplierAccess(data?.supplier.type);
  const { state: sheet, openSheet, setOpen, isOpen } = useProfileSheet();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useDeleteSupplier();
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const setStatus = useSetSupplierStatus();
  const [params, setParams] = useSearchParams();
  useBreadcrumbLabel(data?.supplier.name);

  const raw = params.get('tab');
  const tab: ProfileTab =
    isProfileTab(raw) &&
    (raw !== 'surveys' || isHotel) &&
    (raw !== 'sheets' || !SUPPLIERS_API) &&
    (raw !== 'prices' || !USE_MOCK)
      ? raw
      : 'overview';
  const setTab = (next: ProfileTab) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'overview') p.delete('tab');
        else p.set('tab', next);
        return p;
      },
      { replace: true },
    );

  const seasonRows = useMemo(
    () => (data ? seasonSheetRows(seasons.data ?? [], sheets.data ?? [], data.contracts, today()) : []),
    [data, seasons.data, sheets.data],
  );

  if (isNotFound(profile.error))
    return (
      <NotFoundPage
        message="Không tìm thấy nhà cung cấp — có thể đường dẫn sai hoặc đã bị xoá."
        listTo="/suppliers"
      />
    );
  if (profile.isError)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được hồ sơ nhà cung cấp"
        action={
          <Button variant="outline" size="sm" onClick={() => profile.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (!data) return <ProfileSkeleton />;

  const usable = data.contracts.filter((c) => contractSelectable(c.status));
  // API thật: bảng giá/duyệt giá thuộc phần giá (BE-PRC), chưa có ở BE → ẩn tab và nút tạo bảng giá.
  const newSheetLink =
    !SUPPLIERS_API && access.canSheets && usable.length
      ? `/price-sheets/new?supplierId=${data.supplier.id}${usable.length === 1 ? `&contractId=${usable[0].id}` : ''}`
      : null;
  const tabs: { tab: ProfileTab; count?: number }[] = [
    { tab: 'overview' },
    ...(!USE_MOCK && ['hotel', 'restaurant', 'attraction'].includes(data.supplier.type)
      ? [{ tab: 'market' as const }]
      : []),
    { tab: 'services', count: data.items.filter((i) => i.active).length },
    { tab: 'contracts', count: data.contracts.length },
    ...(USE_MOCK ? [] : [{ tab: 'prices' as const }]),
    ...(SUPPLIERS_API ? [] : [{ tab: 'sheets' as const, count: sheets.data?.length }]),
    { tab: 'surveys' as const, count: surveys.data?.length },
    { tab: 'contacts', count: data.supplier.contacts.length },
  ];

  return (
    <div className="flex flex-col gap-5">
      <ProfileHeader
        profile={data}
        access={access}
        onEdit={() => openSheet('supplier')}
        onDelete={() => setConfirmDelete(true)}
        onToggleStatus={() =>
          data.supplier.status === 'inactive'
            ? setStatus.mutate({ id: data.supplier.id, status: 'active' })
            : setConfirmDeactivate(true)
        }
        statusPending={setStatus.isPending}
        newSheetLink={newSheetLink}
      />
      {access.canEdit && (
        <ConfirmDialog
          open={confirmDeactivate}
          onOpenChange={setConfirmDeactivate}
          title={`Ngừng ${data.supplier.name}?`}
          description={
            <>
              Giá của nhà cung cấp này sẽ ẩn khỏi Kho giá nên không chọn được khi lập báo giá mới. Hợp đồng,
              bảng giá và báo giá cũ giữ nguyên. Bấm “Dùng lại” bất cứ lúc nào để mở lại.
            </>
          }
          confirmLabel="Ngừng"
          pending={setStatus.isPending}
          onConfirm={() =>
            setStatus.mutate(
              { id: data.supplier.id, status: 'inactive' },
              { onSettled: () => setConfirmDeactivate(false) },
            )
          }
        />
      )}
      {access.canDelete && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Xoá ${data.supplier.name}?`}
          description={
            <>
              Xoá hẳn nhà cung cấp <span className="font-medium text-ink">{data.supplier.code}</span> cùng
              liên hệ và danh mục dịch vụ chưa dùng. Không hoàn tác được. NCC đã có hợp đồng, bảng giá hoặc
              quy tắc giá thì không xoá được — dùng “Ngừng” để giữ lịch sử giá.
            </>
          }
          confirmLabel="Xoá nhà cung cấp"
          destructive
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(data.supplier.id, {
              onSuccess: () => navigate('/suppliers', { replace: true }),
              onSettled: () => setConfirmDelete(false),
            })
          }
        />
      )}
      <ProfileTabs
        value={tab}
        onChange={setTab}
        tabs={tabs}
        panels={{
          overview: (
            <OverviewTab
              profile={data}
              access={access}
              seasonRows={seasonRows}
              surveys={surveys.data ?? []}
              onAddContract={() => openSheet('contract')}
            />
          ),
          market: (
            <MarketInsightsTab
              supplierId={data.supplier.id}
              type={data.supplier.type}
              canEdit={access.canEdit}
            />
          ),
          services: <ServicesTab profile={data} canEdit={access.canEdit} />,
          contracts: (
            <ContractsTab
              profile={data}
              sheets={sheets.data ?? []}
              canEdit={access.canEdit}
              canSheets={access.canSheets}
              onEdit={(contract, showPdf) => openSheet('contract', { contract, showPdf })}
            />
          ),
          prices: <SupplierPricesTab profile={data} canEnter={access.canSheets} />,
          sheets: (
            <SheetsTab
              supplierName={data.supplier.name}
              sheets={sheets.data}
              isLoading={sheets.isLoading}
              isError={sheets.isError}
              newSheetLink={newSheetLink}
            />
          ),
          surveys: (
            <SupplierSurveysTab
              supplierId={data.supplier.id}
              rows={surveys.data}
              isLoading={surveys.isLoading}
              canCreate={access.canSurvey}
            />
          ),
          contacts: (
            <ContactsTab
              supplier={data.supplier}
              canEdit={access.canEdit}
              onEdit={(contact) => openSheet('contact', { contact })}
            />
          ),
        }}
      />
      {access.canEdit && (
        <>
          <SupplierFormSheet
            open={isOpen('supplier')}
            onOpenChange={setOpen}
            allowedTypes={[data.supplier.type]}
            supplier={data.supplier}
          />
          <ContractSheet
            open={isOpen('contract')}
            onOpenChange={setOpen}
            supplierId={data.supplier.id}
            supplierName={data.supplier.name}
            contract={sheet.kind === 'contract' ? sheet.contract : undefined}
            initialShowPdf={sheet.kind === 'contract' ? sheet.showPdf : false}
          />
          <ContactSheet
            open={isOpen('contact')}
            onOpenChange={setOpen}
            supplier={data.supplier}
            contact={sheet.kind === 'contact' ? sheet.contact : undefined}
          />
        </>
      )}
    </div>
  );
}
