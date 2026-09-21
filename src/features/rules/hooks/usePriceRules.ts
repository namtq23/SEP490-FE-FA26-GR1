import { useEffect, useState, useCallback } from 'react';
import type { Paginated, ListQuery, Id } from '@/types/common';
import type { PriceRule } from '../services/rule.types';
import { ruleService } from '../services/rule.service';

export interface PriceRulesQuery extends ListQuery {
  category?: string;
  status?: string;
}

export function usePriceRules(initialQuery: PriceRulesQuery = {}) {
  const [data, setData] = useState<Paginated<PriceRule>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [query, setQuery] = useState<PriceRulesQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    category: 'all',
    status: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);

    ruleService
      .listRules(query)
      .then(setData)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Lỗi khi tải danh sách quy tắc giá');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query.page, query.pageSize, query.search, query.category, query.status]); // eslint-disable-line

  useEffect(() => {
    reload();
  }, [reload]);

  const toggleStatus = async (id: Id) => {
    try {
      await ruleService.toggleRuleStatus(id);
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const removeRule = async (id: Id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xoá quy tắc giá này?')) return;
    try {
      await ruleService.removeRule(id);
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi xoá quy tắc giá');
    }
  };

  return {
    data,
    loading,
    error,
    query,
    setQuery,
    reload,
    toggleStatus,
    removeRule,
  };
}
