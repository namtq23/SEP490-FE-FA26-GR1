import { useCallback, useState } from 'react';
import type { SupplierContact } from '../services/supplier.types';
import type { ContractView } from '../services/supplier-view.types';

export type ProfileSheetKind = 'supplier' | 'contract' | 'contact';

interface ProfileSheetState {
  kind: ProfileSheetKind | null;
  open: boolean;
  contract?: ContractView;
  contact?: SupplierContact;
  showPdf?: boolean;
}

/** Một Sheet tại một thời điểm trên Hồ sơ NCC (mở Sheet mới thay Sheet cũ). Giữ dữ liệu khi đóng để không nháy. */
export function useProfileSheet() {
  const [state, setState] = useState<ProfileSheetState>({ kind: null, open: false });
  const openSheet = useCallback(
    (
      kind: ProfileSheetKind,
      payload: { contract?: ContractView; contact?: SupplierContact; showPdf?: boolean } = {},
    ) => setState({ kind, open: true, ...payload }),
    [],
  );
  const setOpen = useCallback((open: boolean) => setState((s) => ({ ...s, open })), []);
  const isOpen = (kind: ProfileSheetKind) => state.open && state.kind === kind;
  return { state, openSheet, setOpen, isOpen };
}
