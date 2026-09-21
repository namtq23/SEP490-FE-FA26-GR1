import { useUsers } from '../../hooks/useUsers';
import {
  UserStats,
  UserFilterBar,
  UserTable,
  UserFormModal,
  UserDetailModal,
  LockUserModal,
} from '../../components';
import type { User, CreateUserInput, UpdateUserInput } from '../../services/user.types';
import styles from './UserListPage.module.css';

export function UserListPage() {
  const {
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
    refresh,
  } = useUsers();

  const handleOpenCreateModal = () => {
    setFormModal({
      isOpen: true,
      mode: 'create',
    });
  };

  const handleOpenEditModal = (user: User) => {
    setFormModal({
      isOpen: true,
      mode: 'edit',
      user,
    });
  };

  const handleOpenDetailModal = (user: User) => {
    setDetailModal({
      isOpen: true,
      user,
    });
  };

  const handleOpenLockModal = (user: User) => {
    setLockModal({
      isOpen: true,
      user,
    });
  };

  const handleSaveUser = async (input: CreateUserInput | UpdateUserInput) => {
    if ('id' in input) {
      await handleUpdateUser(input);
    } else {
      await handleCreateUser(input);
    }
  };

  const handleConfirmLock = async (userId: string, reason?: string) => {
    await handleToggleLock(userId, reason);
  };

  return (
    <div className={styles.page}>
      {/* Page Header */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>👥 Quản lý Người dùng & Phân quyền</h1>
          <p className={styles.subtitle}>
            Quản trị danh sách nhân sự, phân vai trò nghiệp vụ (RBAC), kiểm soát tài khoản và trạng thái truy cập hệ thống.
          </p>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div className={styles.errorMessage}>
          <span>⚠️ {error}</span>
          <button
            type="button"
            onClick={refresh}
            style={{
              background: 'none',
              border: '1px solid currentColor',
              borderRadius: 'var(--radius-sm)',
              padding: '2px 8px',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 4 Thẻ KPI Người dùng */}
      <UserStats stats={stats} loading={loading} />

      {/* Thanh tìm kiếm và bộ lọc */}
      <UserFilterBar
        query={query}
        onQueryChange={updateQuery}
        onReset={resetFilters}
        onAddUser={handleOpenCreateModal}
      />

      {/* Bảng danh sách người dùng (Task 1: List users) */}
      <UserTable
        users={users}
        total={total}
        page={query.page ?? 1}
        pageSize={query.pageSize ?? 10}
        loading={loading}
        onPageChange={(newPage) => updateQuery({ page: newPage })}
        onViewDetail={handleOpenDetailModal}
        onEdit={handleOpenEditModal}
        onToggleLock={handleOpenLockModal}
      />

      {/* Modal Thêm mới (Task 2) & Chỉnh sửa (Task 4) */}
      <UserFormModal
        isOpen={formModal.isOpen}
        mode={formModal.mode}
        user={formModal.user}
        onClose={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveUser}
      />

      {/* Modal Xem chi tiết người dùng (Task 3) */}
      <UserDetailModal
        isOpen={detailModal.isOpen}
        user={detailModal.user}
        onClose={() => setDetailModal((prev) => ({ ...prev, isOpen: false }))}
        onEdit={handleOpenEditModal}
        onToggleLock={handleOpenLockModal}
      />

      {/* Modal Khóa / Mở khóa người dùng (Task 5) */}
      <LockUserModal
        isOpen={lockModal.isOpen}
        user={lockModal.user}
        onClose={() => setLockModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmLock}
      />
    </div>
  );
}
