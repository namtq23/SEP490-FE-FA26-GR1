import { useQueryClient } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import { executeQuotationCommand, type QuotationCommand } from '../services/quotation-workspace.api';
import { quoteKeys } from './use-quotes';

export function useApiQuotation(id: string) {
  const client = useQueryClient();
  return useServiceMutation((command: QuotationCommand) => executeQuotationCommand(id, command), {
    onSuccess: (next) => {
      client.setQueryData(quoteKeys.detail(next.id), next);
      for (const queryKey of [
        [...quoteKeys.all, 'list'],
        quoteKeys.statusHistory(next.id),
        ['quotation-versions'],

        ['dashboard'],
        ['reports'],
      ]) {
        void client.invalidateQueries({ queryKey });
      }
    },
  });
}
