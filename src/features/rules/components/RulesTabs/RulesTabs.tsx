import { RouteTabs } from '@/components/common/RouteTabs';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSharedRules } from '../../hooks/use-rules';

/** Quy tắc · Ngoại lệ NCC · Phân tích markup · Quy tắc dùng chung (tab theo quyền, kèm số chờ duyệt). */
export function RulesTabs() {
  const { can } = usePermissions();
  const rules = !can('rules.view');
  const showShared = can('shared_rules.view');
  const shared = useSharedRules();
  const pending = showShared ? (shared.data?.filter((r) => r.status === 'pending').length ?? 0) : 0;
  return (
    <RouteTabs
      label="Quy tắc giá"
      tabs={[
        { to: '/rules', label: 'Quy tắc', hidden: rules },
        { to: '/rules/exceptions', label: 'Ngoại lệ nhà cung cấp', hidden: rules },
        { to: '/rules/markup', label: 'Phân tích markup', hidden: rules },
        {
          to: '/rules/shared',
          label: pending ? `Quy tắc dùng chung (${pending} chờ duyệt)` : 'Quy tắc dùng chung',
          hidden: !showShared,
        },
      ]}
    />
  );
}
