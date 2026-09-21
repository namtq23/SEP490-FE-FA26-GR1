import { useEffect, useState, useCallback } from 'react';
import type { Paginated } from '@/types/common';
import type {
  PriceApprovalSummary,
  ApprovalQueueQuery,
  ApprovalStatus,
} from '../services/approval.types';
import { approvalService } from '../services/approval.service';

export interface ApprovalQueueStats {
  total: number;
  pending: number;
  approved: number;
  returned: number;
}

export function useApprovalQueue(initialQuery: ApprovalQueueQuery = {}) {
  const [data, setData] = useState<Paginated<PriceApprovalSummary>>();
  const [stats, setStats] = useState<ApprovalQueueStats>({
    total: 0,
    pending: 0,
    approved: 0,
    returned: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [query, setQuery] = useState<ApprovalQueueQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    status: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);

    // Tải đồng thời danh sách theo query và thống kê toàn bộ
    Promise.all([
      approvalService.getQueue(query),
      approvalService.getQueue({ status: 'all', pageSize: 100 }),
    ])
      .then(([queueData, allData]) => {
        setData(queueData);

        const allItems = allData.items;
        setStats({
          total: allItems.length,
          pending: allItems.filter((i) => i.status === 'pending').length,
          approved: allItems.filter((i) => i.status === 'approved').length,
          returned: allItems.filter((i) => i.status === 'returned').length,
        });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Có lỗi khi tải danh sách duyệt bảng giá');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query.page, query.pageSize, query.search, query.status]); // eslint-disable-line

  useEffect(() => {
    reload();
  }, [reload]);

  const setStatusFilter = (status: ApprovalStatus | 'all') => {
    setQuery((prev) => ({ ...prev, status, page: 1 }));
  };

  const setSearch = (search: string) => {
    setQuery((prev) => ({ ...prev, search, page: 1 }));
  };

  return {
    data,
    stats,
    loading,
    error,
    query,
    setQuery,
    setStatusFilter,
    setSearch,
    reload,
  };
}
