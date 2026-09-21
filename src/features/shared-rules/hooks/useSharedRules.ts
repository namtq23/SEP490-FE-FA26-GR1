import { useState, useEffect, useCallback } from 'react';
import type {
  SharedPriceRule,
  SharedRuleStatsSummary,
  SharedRuleStatus,
  DepartmentSource,
  ApproveSharedRuleInput,
  RejectSharedRuleInput,
} from '../services/sharedRule.types';
import { sharedRuleService } from '../services/sharedRule.service';

export function useSharedRules() {
  const [stats, setStats] = useState<SharedRuleStatsSummary>();
  const [rules, setRules] = useState<SharedPriceRule[]>([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SharedRuleStatus | 'all'>('all');
  const [deptFilter, setDeptFilter] = useState<DepartmentSource | 'all'>('all');

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string>();

  // Modals
  const [selectedRule, setSelectedRule] = useState<SharedPriceRule | null>(null);
  const [activeModal, setActiveModal] = useState<'detail' | 'approve' | 'reject' | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [st, listRes] = await Promise.all([
        sharedRuleService.getStats(),
        sharedRuleService.listRules({
          page,
          pageSize,
          search,
          status: statusFilter,
          department: deptFilter,
        }),
      ]);
      setStats(st);
      setRules(listRes.items);
      setTotal(listRes.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, statusFilter, deptFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetail = (rule: SharedPriceRule) => {
    setSelectedRule(rule);
    setActiveModal('detail');
  };

  const openApprove = (rule: SharedPriceRule) => {
    setSelectedRule(rule);
    setActiveModal('approve');
  };

  const openReject = (rule: SharedPriceRule) => {
    setSelectedRule(rule);
    setActiveModal('reject');
  };

  const closeModal = () => {
    setSelectedRule(null);
    setActiveModal(null);
  };

  const handleApprove = async (input: Omit<ApproveSharedRuleInput, 'ruleId'>) => {
    if (!selectedRule) return;
    setActionLoading(true);
    try {
      await sharedRuleService.approveRule({
        ...input,
        ruleId: selectedRule.id,
      });
      closeModal();
      await loadData();
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (input: Omit<RejectSharedRuleInput, 'ruleId'>) => {
    if (!selectedRule) return;
    setActionLoading(true);
    try {
      await sharedRuleService.rejectRule({
        ...input,
        ruleId: selectedRule.id,
      });
      closeModal();
      await loadData();
    } finally {
      setActionLoading(false);
    }
  };

  return {
    stats,
    rules,
    total,
    page,
    setPage,
    pageSize,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    deptFilter,
    setDeptFilter,
    loading,
    actionLoading,
    error,
    selectedRule,
    activeModal,
    openDetail,
    openApprove,
    openReject,
    closeModal,
    handleApprove,
    handleReject,
    reload: loadData,
  };
}
