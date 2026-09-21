import { useState, useEffect, useCallback } from 'react';
import type {
  User,
  UserStatsSummary,
  UserQuery,
  CreateUserInput,
  UpdateUserInput,
} from '../services/user.types';
import type { Id } from '@/types/common';
import { userService } from '../services/user.service';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<UserStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bộ lọc tìm kiếm
  const [query, setQuery] = useState<UserQuery>({
    search: '',
    role: 'all',
    status: 'all',
    department: 'all',
    page: 1,
    pageSize: 10,
  });

  // Modal States
  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    user?: User;
  }>({
    isOpen: false,
    mode: 'create',
  });

  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    user?: User;
  }>({
    isOpen: false,
  });

  const [lockModal, setLockModal] = useState<{
    isOpen: boolean;
    user?: User;
  }>({
    isOpen: false,
  });

  // Fetch dữ liệu
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsRes, listRes] = await Promise.all([
        userService.getStats(),
        userService.listUsers(query),
      ]);

      setStats(statsRes);
      setUsers(listRes.items);
      setTotal(listRes.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi khi tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Bộ lọc handlers
  const updateQuery = (updates: Partial<UserQuery>) => {
    setQuery((prev) => ({
      ...prev,
      ...updates,
      page: updates.page !== undefined ? updates.page : 1, // Reset trang khi thay đổi filter trừ khi chỉ đổi page
    }));
  };

  const resetFilters = () => {
    setQuery({
      search: '',
      role: 'all',
      status: 'all',
      department: 'all',
      page: 1,
      pageSize: 10,
    });
  };

  // Thao tác CRUD
  const handleCreateUser = async (input: CreateUserInput) => {
    const newUser = await userService.createUser(input);
    await loadData();
    return newUser;
  };

  const handleUpdateUser = async (input: UpdateUserInput) => {
    const updated = await userService.updateUser(input);
    await loadData();
    return updated;
  };

  const handleToggleLock = async (userId: Id, reason?: string) => {
    const result = await userService.toggleLockUser({ id: userId, reason });
    await loadData();
    return result;
  };

  return {
    users,
    total,
    stats,
    loading,
    error,
    query,
    updateQuery,
    resetFilters,
    formModal,
    setFormModal,
    detailModal,
    setDetailModal,
    lockModal,
    setLockModal,
    handleCreateUser,
    handleUpdateUser,
    handleToggleLock,
    refresh: loadData,
  };
}
