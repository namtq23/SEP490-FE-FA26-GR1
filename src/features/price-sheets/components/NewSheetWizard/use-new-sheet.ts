import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { editableServiceTypes } from '@/lib/permissions';
import type { Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSeasons, useSegments } from '@/features/settings/hooks/use-catalog';
import { useContracts, useSupplier, useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import { useCreatePriceSheet, usePriceSheets } from '../../hooks/use-price-sheets';
import { firstFreeSeason, wizardContracts, wizardSeasons, wizardSuppliers } from '../../utils/sheet-wizard';

/** Dữ liệu + lựa chọn tuần tự NCC › HĐ › Mùa của "Tạo bảng giá"; điền sẵn từ URL (?supplierId&contractId&seasonId). */
export function useNewSheet() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = usePermissions();
  const [supplierId, setSupplierId] = useState<Id | undefined>(params.get('supplierId') ?? undefined);
  const [contractId, setContractId] = useState<Id | undefined>(params.get('contractId') ?? undefined);
  const [seasonId, setSeasonId] = useState<Id | undefined>(params.get('seasonId') ?? undefined);
  const suppliers = useSuppliers();
  const contracts = useContracts(supplierId);
  const supplier = useSupplier(supplierId);
  const seasons = useSeasons();
  const segments = useSegments();
  const sheets = usePriceSheets(supplierId ? { supplierId } : {});
  const create = useCreatePriceSheet();
  const autoCreated = useRef(false);

  const supplierOptions = useMemo(
    () => wizardSuppliers(suppliers.data ?? [], user ? editableServiceTypes(user) : []),
    [suppliers.data, user],
  );
  const contractOptions = useMemo(
    () => wizardContracts((contracts.data ?? []).filter((c) => c.supplierId === supplierId)),
    [contracts.data, supplierId],
  );
  const contract = contractOptions.find((o) => o.contract.id === contractId)?.contract;
  const seasonOptions = useMemo(
    () =>
      contract
        ? wizardSeasons(
            seasons.data ?? [],
            contract,
            (sheets.data ?? []).map((r) => r.sheet),
          )
        : [],
    [contract, seasons.data, sheets.data],
  );
  const seasonOption = seasonOptions.find((o) => o.season.id === seasonId);

  // Chỉ có một HĐ chọn được → điền sẵn (mở từ hồ sơ NCC).
  useEffect(() => {
    const selectable = contractOptions.filter((o) => !o.disabled);
    if (!contractId && selectable.length === 1) setContractId(selectable[0].contract.id);
  }, [contractOptions, contractId]);

  const ready =
    !!supplierId && !!contract && !!seasonOption && !seasonOption.disabled && !seasonOption.existingSheetId;
  const startCreate = () => {
    if (!ready || create.isPending) return;
    create.mutate(
      { supplierId: supplierId!, contractId: contract!.id, seasonId: seasonOption!.season.id },
      { onSuccess: (s) => navigate(`/price-sheets/${s.id}`, { replace: true }) },
    );
  };

  // Mở từ thẻ việc / hồ sơ với đủ 3 bước → tạo nháp và mở Trình nhập ngay (Flow 1).
  const prefilled = params.has('supplierId') && params.has('contractId') && params.has('seasonId');
  const existingId = prefilled ? seasonOption?.existingSheetId : undefined;
  useEffect(() => {
    if (autoCreated.current) return;
    if (existingId) {
      // Mùa này đã có bảng (vd vừa tạo xong rồi bấm Quay lại) → mở bảng đã có.
      autoCreated.current = true;
      navigate(`/price-sheets/${existingId}`, { replace: true });
    } else if (prefilled && ready) {
      autoCreated.current = true;
      startCreate();
    }
  });

  return {
    supplierId,
    contractId,
    seasonId,
    selectSupplier: (id: Id) => {
      setSupplierId(id);
      setContractId(undefined);
      setSeasonId(undefined);
    },
    selectContract: (id: Id) => {
      setContractId(id);
      setSeasonId(undefined);
    },
    selectSeason: (id: Id) => {
      const option = seasonOptions.find((o) => o.season.id === id);
      if (option?.existingSheetId) navigate(`/price-sheets/${option.existingSheetId}`);
      else setSeasonId(id);
    },
    supplierOptions,
    contractOptions,
    seasonOptions,
    suggestedSeason: firstFreeSeason(seasonOptions),
    supplier: supplier.data,
    contract,
    seasonOption,
    segmentCount: segments.data?.length ?? 0,
    loading: suppliers.isLoading,
    ready,
    creating: create.isPending,
    startCreate,
  };
}
