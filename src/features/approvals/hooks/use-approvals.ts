import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import {
  approvalService,
  type ApprovalQueueFilter,
  type ApproveInput,
  type ReturnInput,
} from '../services/approval.service';

export const approvalKeys = {
  all: ['approvals'] as const,
  queue: (filter: ApprovalQueueFilter) => [...approvalKeys.all, 'queue', filter] as const,
};

export const useApprovalQueue = (filter: ApprovalQueueFilter = {}) =>
  useQuery({ queryKey: approvalKeys.queue(filter), queryFn: () => approvalService.queue(filter) });

const invalidate = [approvalKeys.all, ['price-sheets'], ['rates'], ['dashboard'], ['notifications']];

export const useApproveSheet = () =>
  useServiceMutation(
    ({ sheetId, input }: { sheetId: Id; input: ApproveInput }) => approvalService.approve(sheetId, input),
    // Màn duyệt tự toast kèm số ô: "Đã duyệt — 16 ô vào Kho giá".
    { invalidate, successMessage: false },
  );

export const useReturnSheet = () =>
  useServiceMutation(
    ({ sheetId, input }: { sheetId: Id; input: ReturnInput }) => approvalService.returnSheet(sheetId, input),
    {
      invalidate,
      successMessage: 'Đã trả về bảng giá',
    },
  );
