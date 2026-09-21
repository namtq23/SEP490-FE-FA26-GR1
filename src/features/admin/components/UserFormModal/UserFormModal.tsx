import { useState, useEffect, type FormEvent } from 'react';
import type { User, CreateUserInput, UpdateUserInput } from '../../services/user.types';
import type { Role } from '@/types/common';
import { mockRolePermissions } from '../../mocks/user.fixture';
import { Modal, Button, Field } from '@/components';
import styles from './UserFormModal.module.css';

interface UserFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  user?: User;
  onClose: () => void;
  onSave: (input: CreateUserInput | UpdateUserInput) => Promise<void>;
}

const DEPARTMENTS = [
  'Phòng Quản lý Lưu trú & Khách sạn',
  'Phòng Kinh doanh & Thị trường Inbound',
  'Phòng Kinh doanh & Thị trường Nội địa',
  'Ban Giám đốc & Tổng quản',
  'Phòng Công nghệ & Quản trị Hệ thống',
];

export function UserFormModal({
  isOpen,
  mode,
  user,
  onClose,
  onSave,
}: UserFormModalProps) {
  const [name, setName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [position, setPosition] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [initialPassword, setInitialPassword] = useState('TravelERP@2026');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && mode === 'edit') {
      setName(user.name);
      setEmployeeCode(user.employeeCode);
      setEmail(user.email);
      setPhone(user.phone);
      setDepartment(user.department);
      setPosition(user.position);
      setRole(user.role);
    } else {
      setName('');
      setEmployeeCode(`NV-${Math.floor(1000 + Math.random() * 9000)}`);
      setEmail('');
      setPhone('');
      setDepartment(DEPARTMENTS[0]);
      setPosition('Chuyên viên');
      setRole('staff');
      setInitialPassword('TravelERP@2026');
    }
    setError(null);
  }, [user, mode, isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !employeeCode.trim() || !email.trim() || !phone.trim()) {
      setError('Vui lòng điền đầy đủ các thông tin bắt buộc (*)');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      if (mode === 'create') {
        await onSave({
          name: name.trim(),
          employeeCode: employeeCode.trim().toUpperCase(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          department,
          position: position.trim(),
          role,
          initialPassword,
          status: 'active',
        });
      } else if (user) {
        await onSave({
          id: user.id,
          name: name.trim(),
          employeeCode: employeeCode.trim().toUpperCase(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          department,
          position: position.trim(),
          role,
        });
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi lưu thông tin người dùng.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const currentRoleMeta = mockRolePermissions[role];

  return (
    <Modal
      onClose={onClose}
      title={mode === 'create' ? '➕ Thêm người dùng mới' : `✏️ Chỉnh sửa tài khoản: ${user?.name}`}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorMessage}>{error}</div>}

        <div className={styles.row}>
          <Field
            label="Họ và tên"
            required
            placeholder="vd: Nguyễn Văn An"
            value={name}
            onChange={setName}
          />
          <Field
            label="Mã nhân viên"
            required
            placeholder="vd: NV-STAFF-05"
            value={employeeCode}
            onChange={setEmployeeCode}
          />
        </div>

        <div className={styles.row}>
          <Field
            label="Email công ty"
            required
            type="email"
            placeholder="vd: an.nv@travelerp.vn"
            value={email}
            onChange={setEmail}
          />
          <Field
            label="Số điện thoại"
            required
            placeholder="vd: 0912345678"
            value={phone}
            onChange={setPhone}
          />
        </div>

        <div className={styles.row}>
          <div>
            <label style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
              Phòng ban <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <select
              style={{ width: '100%', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <Field
            label="Chức danh công việc"
            required
            placeholder="vd: Chuyên viên Hợp đồng & Biểu giá"
            value={position}
            onChange={setPosition}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
            Vai trò hệ thống <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <select
            style={{ width: '100%', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="staff">Staff: Nhân viên Lưu trú (Nhập giá phòng)</option>
            <option value="manager">Manager: Quản lý Lưu trú (Duyệt bảng giá & Rules)</option>
            <option value="department_head">Department Head: Trưởng bộ phận (Báo cáo & Kho giá)</option>
            <option value="seller">Seller: Nhân viên Kinh doanh (Báo giá Tour)</option>
            <option value="admin">Admin: Quản trị viên Hệ thống</option>
          </select>

          {currentRoleMeta && (
            <div className={styles.roleHelpBox}>
              <div className={styles.roleHelpTitle}>📌 Trách nhiệm: {currentRoleMeta.roleName}</div>
              <div className={styles.roleHelpDesc}>{currentRoleMeta.description}</div>
            </div>
          )}
        </div>

        {mode === 'create' && (
          <Field
            label="Mật khẩu khởi tạo"
            hint="Nhân viên sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên"
            value={initialPassword}
            onChange={setInitialPassword}
          />
        )}

        <div className={styles.actions}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Đang lưu...' : mode === 'create' ? 'Tạo tài khoản' : 'Lưu thay đổi'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
