import { useEffect, useState, useCallback } from 'react';
import type { Paginated, ListQuery, Id } from '@/types/common';
import type { PriceException } from '../services/rule.types';
import { ruleService } from '../services/rule.service';

export interface PriceExceptionsQuery extends ListQuery {
  status?: string;
  partnerId?: string;
}

export function usePriceExceptions(initialQuery: PriceExceptionsQuery = {}) {
  const [data, setData] = useState<Paginated<PriceException>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [query, setQuery] = useState<PriceExceptionsQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    status: 'all',
    partnerId: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);

    ruleService
      .listExceptions(query)
      .then(setData)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Lỗi khi tải danh sách ngoại lệ giá');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query.page, query.pageSize, query.search, query.status, query.partnerId]); // eslint-disable-line

  useEffect(() => {
    reload();
  }, [reload]);

  const toggleStatus = async (id: Id) => {
    try {
      await ruleService.toggleExceptionStatus(id);
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái');
    }
  };

  const removeException = async (id: Id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xoá ngoại lệ giá này?')) return;
    try {
      await ruleService.removeException(id);
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi xoá ngoại lệ giá');
    }
  };

  const approveException = async (id: Id, comment?: string) => {
    try {
      if (ruleService.approveException) {
        await ruleService.approveException(id, comment);
      }
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi phê duyệt ngoại lệ');
    }
  };

  const rejectException = async (id: Id, comment?: string) => {
    try {
      if (ruleService.rejectException) {
        await ruleService.rejectException(id, comment);
      }
      reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi từ chối ngoại lệ');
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
    approveException,
    rejectException,
    removeException,
  };
}
