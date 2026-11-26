import { useQueryClient } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import { executeQuotationCommand, type QuotationCommand } from '../services/quotation-workspace.api';
import { authKeys } from '@/features/auth/hooks/auth-keys';
import { quoteKeys } from './use-quotes';

export function useApiQuotation(id: string) {
  const client = useQueryClient();
  return useServiceMutation((command: QuotationCommand) => executeQuotationCommand(id, command), {
    onSuccess: async (next) => {
      const comparisonKey = [...quoteKeys.all, 'comparison', Number(next.id)];
      await client.cancelQueries({ queryKey: comparisonKey, exact: true });
      if (next.apiDetail) client.setQueryData(comparisonKey, next.apiDetail);
      client.setQueryData(quoteKeys.detail(next.id), next);
      for (const queryKey of [
        [...quoteKeys.all, 'list'],
        [...quoteKeys.all, 'partner-linked'],
        quoteKeys.statusHistory(next.id),
        [...quoteKeys.all, 'approval', next.id],
        ['quotation-pricing', next.id],
        ['quotation-versions'],

        ['dashboard'],
        ['reports'],
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    },
    // BE chặn gửi vì quyền gửi thẳng vừa bị Quản trị bớt → nạp lại quyền để nút đổi sang "Gửi duyệt".
    onError: (error) => {
      if (/duyệt/i.test(error.message)) void client.invalidateQueries({ queryKey: authKeys.session });
    },
  });
}
