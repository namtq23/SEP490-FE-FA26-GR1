import { useEffect, useState, useCallback } from 'react';
import type { Id } from '@/types/common';
import type {
  PriceApprovalDetail,
  ApprovePriceInput,
  ReturnPriceInput,
} from '../services/approval.types';
import { approvalService } from '../services/approval.service';

export function usePriceReview(sheetId: Id | undefined) {
  const [detail, setDetail] = useState<PriceApprovalDetail>();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string>();

  const reload = useCallback(() => {
    if (!sheetId) return;
    setLoading(true);
    setError(undefined);

    approvalService
      .getDetail(sheetId)
      .then(setDetail)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Không thể tải chi tiết bảng giá');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [sheetId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const approveSheet = async (input: Omit<ApprovePriceInput, 'sheetId'>) => {
    if (!sheetId) return;
    setActionLoading(true);
    try {
      const updated = await approvalService.approve({ ...input, sheetId });
      setDetail(updated);
      return updated;
    } finally {
      setActionLoading(false);
    }
  };

  const returnSheet = async (input: Omit<ReturnPriceInput, 'sheetId'>) => {
    if (!sheetId) return;
    setActionLoading(true);
    try {
      const updated = await approvalService.returnSheet({ ...input, sheetId });
      setDetail(updated);
      return updated;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    detail,
    loading,
    actionLoading,
    error,
    reload,
    approveSheet,
    returnSheet,
  };
}
