import { useQueryClient } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import { executeQuotationCommand, type QuotationCommand } from '../services/quotation-workspace.api';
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
        ['quotation-pricing', next.id],
        ['quotation-versions'],

        ['dashboard'],
        ['reports'],
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    },
  });
}
