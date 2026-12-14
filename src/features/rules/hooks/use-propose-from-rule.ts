import { useNavigate } from 'react-router';
import type { PriceException, PriceRule } from '../services/rule.types';
import { useSaveSharedDraft } from './use-rules';

/** "Đề xuất dùng chung" từ một quy tắc: tạo nháp dùng chung cùng nội dung rồi mở màn Quy tắc dùng chung. */
export function useProposeFromRule() {
  const navigate = useNavigate();
  const save = useSaveSharedDraft();
  return (rule: PriceRule | PriceException) => {
    if (save.isPending) return;
    save.mutate(
      {
        input: {
          name: rule.name,
          kind: rule.kind,
          value: rule.value,
          serviceTypes: rule.serviceTypes,
          conditions: rule.conditions,
          validFrom: rule.validFrom,
          validTo: rule.validTo,
          focPolicy: rule.focPolicy,
          minNights: rule.minNights,
          note: rule.note,
        },
      },
      { onSuccess: (shared) => navigate(`/rules/shared?id=${shared.id}`) },
    );
  };
}
