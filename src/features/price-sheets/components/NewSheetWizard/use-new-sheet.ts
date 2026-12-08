import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { editableServiceTypes } from '@/lib/permissions';
import type { Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isVisaTransport } from '@/features/group-operations/role-access';
import { useSeasons, useSegments } from '@/features/settings/hooks/use-catalog';
import {
  useAddenda,
  useContracts,
  useSupplier,
  useSuppliers,
} from '@/features/suppliers/hooks/use-suppliers';
import { PRINCIPLE_KIND } from '@/features/suppliers/services/contract.types';
import { useCreatePriceSheet, usePriceSheets } from '../../hooks/use-price-sheets';
import type { SheetFile } from '../../services/price-sheet.types';
import {
  firstFreeSeason,
  wizardAddenda,
  wizardContracts,
  wizardSeasons,
  wizardSuppliers,
} from '../../utils/sheet-wizard';

/** Dữ liệu + lựa chọn tuần tự NCC › HĐ › Mùa của "Tạo bảng giá"; điền sẵn từ URL (?supplierId&contractId&seasonId). */
export function useNewSheet() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = usePermissions();
  const [supplierId, setSupplierId] = useState<Id | undefined>(params.get('supplierId') ?? undefined);
  const [contractId, setContractId] = useState<Id | undefined>(params.get('contractId') ?? undefined);
  const [addendumId, setAddendumId] = useState<Id | undefined>(params.get('addendumId') ?? undefined);
  const [seasonId, setSeasonId] = useState<Id | undefined>(params.get('seasonId') ?? undefined);
  const suppliers = useSuppliers();
  const contracts = useContracts(supplierId);
  const supplier = useSupplier(supplierId);
  const seasons = useSeasons();
  const segments = useSegments();
  const sheets = usePriceSheets(supplierId ? { supplierId } : {});
  const create = useCreatePriceSheet();
  const autoCreated = useRef(false);
  const [file, setFile] = useState<SheetFile | null>(null);
  const [contractFile, setContractFile] = useState<SheetFile | null | undefined>(undefined);
  const [uploadingSheet, setUploadingSheet] = useState(false);
  const [uploadingContract, setUploadingContract] = useState(false);
  const uploading = uploadingSheet || uploadingContract;

  const supplierOptions = useMemo(
    () =>
      wizardSuppliers(
        suppliers.data ?? [],
        isVisaTransport(user) ? ['vehicle'] : user ? editableServiceTypes(user) : [],
      ),
    [suppliers.data, user],
  );
  const contractOptions = useMemo(
    () => wizardContracts((contracts.data ?? []).filter((c) => c.supplierId === supplierId)),
    [contracts.data, supplierId],
  );
  const contract = contractOptions.find((o) => o.contract.id === contractId)?.contract;
  // HĐ nguyên tắc chốt giá bằng phụ lục offer → thêm một bước chọn đợt offer giữa HĐ và mùa (BE-PRC-29).
  const isPrinciple = contract?.kind === PRINCIPLE_KIND;
  const addenda = useAddenda(isPrinciple ? contract?.id : undefined);
  const addendumOptions = useMemo(() => wizardAddenda(addenda.data ?? []), [addenda.data]);
  const addendum = addendumOptions.find((o) => o.addendum.id === addendumId)?.addendum;
  const seasonOptions = useMemo(
    () =>
      contract && (!isPrinciple || addendum)
        ? wizardSeasons(
            seasons.data ?? [],
            contract,
            (sheets.data ?? []).map((r) => r.sheet),
            addendum,
          )
        : [],
    [addendum, contract, isPrinciple, seasons.data, sheets.data],
  );
  const seasonOption = seasonOptions.find((o) => o.season.id === seasonId);

  // Chỉ có một HĐ chọn được → điền sẵn (mở từ hồ sơ NCC).
  useEffect(() => {
    const selectable = contractOptions.filter((o) => !o.disabled);
    if (!contractId && selectable.length === 1) setContractId(selectable[0].contract.id);
  }, [contractOptions, contractId]);

  // Chỉ có một đợt offer còn hiệu lực → điền sẵn, khỏi bắt chọn lại.
  useEffect(() => {
    const selectable = addendumOptions.filter((o) => !o.disabled);
    if (!addendumId && selectable.length === 1) setAddendumId(selectable[0].addendum.id);
  }, [addendumOptions, addendumId]);

  const ready =
    (!isVisaTransport(user) || supplier.data?.supplier.type === 'vehicle') &&
    !!supplier.data &&
    supplier.data?.supplier.type !== 'attraction' &&
    !!supplierId &&
    !!contract &&
    (!isPrinciple || !!addendum) &&
    !!seasonOption &&
    !seasonOption.disabled &&
    !seasonOption.existingSheetId;
  const startCreate = () => {
    if (!ready || create.isPending || uploading) return;
    create.mutate(
      {
        supplierId: supplierId!,
        contractId: contract!.id,
        addendumId: addendum?.id,
        seasonId: seasonOption!.season.id,
        file: file ?? undefined,
        contractFile,
      },
      { onSuccess: (s) => navigate(`/price-sheets/${s.id}`, { replace: true }) },
    );
  };

  // Mở từ thẻ việc / hồ sơ với đủ 3 bước → tạo nháp và mở Trình nhập ngay (Flow 1).
  const prefilled = params.has('supplierId') && params.has('contractId') && params.has('seasonId');
  const existingId = prefilled ? seasonOption?.existingSheetId : undefined;
  useEffect(() => {
    if (isVisaTransport(user) && supplier.data?.supplier.type !== 'vehicle') return;
    if (supplier.data?.supplier.type === 'attraction') return;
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
    addendumId,
    seasonId,
    selectSupplier: (id: Id) => {
      setFile(null);
      setContractFile(undefined);
      setSupplierId(id);
      setContractId(undefined);
      setAddendumId(undefined);
      setSeasonId(undefined);
    },
    selectContract: (id: Id) => {
      setFile(null);
      setContractFile(undefined);
      setContractId(id);
      setAddendumId(undefined);
      setSeasonId(undefined);
    },
    selectAddendum: (id: Id) => {
      setFile(null);
      setAddendumId(id);
      setSeasonId(undefined);
    },
    selectSeason: (id: Id) => {
      setFile(null);
      const option = seasonOptions.find((o) => o.season.id === id);
      if (option?.existingSheetId) navigate(`/price-sheets/${option.existingSheetId}`);
      else setSeasonId(id);
    },
    supplierOptions,
    contractOptions,
    addendumOptions,
    seasonOptions,
    suggestedSeason: firstFreeSeason(seasonOptions),
    supplier: isVisaTransport(user) && supplier.data?.supplier.type !== 'vehicle' ? undefined : supplier.data,
    contract,
    needsAddendum: isPrinciple,
    addendum,
    seasonOption,
    segmentCount: segments.data?.filter((s) => !s.disabled).length ?? 0,
    loading: suppliers.isLoading,
    ready,
    creating: create.isPending,
    startCreate,
    file,
    setFile,
    contractFile,
    setContractFile,
    uploading,
    setUploadingSheet,
    setUploadingContract,
    /** Mọi bảng giá khác của NCC đang chọn (mùa/HĐ/phụ lục khác) — để so sánh khi tạo bảng mới. */
    compareSheets: sheets.data ?? [],
  };
}
