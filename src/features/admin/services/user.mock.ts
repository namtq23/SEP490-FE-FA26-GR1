import type {
  User,
  UserStatsSummary,
  UserQuery,
  CreateUserInput,
  UpdateUserInput,
  LockUserPayload,
  UserService,
  UserStatus,
} from './user.types';
import type { Paginated, Id, Role } from '@/types/common';
import { mockUsers } from '../mocks/user.fixture';

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

let usersState: User[] = [...mockUsers];

const AVATAR_COLORS = [
  '#2b6cb0', '#319795', '#d69e2e', '#38a169',
  '#805ad5', '#dd6b20', '#3182ce', '#4a5568',
];

export const userMockService: UserService = {
  async getStats(): Promise<UserStatsSummary> {
    await delay(200);
    const activeUsers = usersState.filter((u) => u.status === 'active').length;
    const lockedUsers = usersState.filter((u) => u.status === 'locked').length;

    const roleCounts: Record<Role, number> = {
      staff: 0,
      manager: 0,
      department_head: 0,
      seller: 0,
      admin: 0,
    };

    usersState.forEach((u) => {
      if (roleCounts[u.role] !== undefined) {
        roleCounts[u.role] += 1;
      }
    });

    return {
      totalUsers: usersState.length,
      activeUsers,
      lockedUsers,
      roleCounts,
    };
  },

  async listUsers(query: UserQuery = {}): Promise<Paginated<User>> {
    await delay(250);
    let list = [...usersState];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase().trim();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.employeeCode.toLowerCase().includes(q) ||
          u.phone.includes(q) ||
          u.department.toLowerCase().includes(q)
      );
    }

    if (query.role && query.role !== 'all') {
      list = list.filter((u) => u.role === query.role);
    }

    if (query.status && query.status !== 'all') {
      list = list.filter((u) => u.status === query.status);
    }

    if (query.department && query.department !== 'all') {
      list = list.filter((u) => u.department === query.department);
    }

    // Sắp xếp: admin và active trước, hoặc theo ngày cập nhật mới nhất
    list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const paginatedItems = list.slice(start, start + pageSize);

    return {
      items: paginatedItems,
      total: list.length,
      page,
      pageSize,
    };
  },

  async getUserById(id: Id): Promise<User> {
    await delay(150);
    const user = usersState.find((u) => u.id === id);
    if (!user) throw new Error(`Không tìm thấy người dùng ID: ${id}`);
    return user;
  },

  async createUser(input: CreateUserInput): Promise<User> {
    await delay(350);

    const emailExists = usersState.some(
      (u) => u.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    if (emailExists) {
      throw new Error(`Email "${input.email}" đã tồn tại trong hệ thống.`);
    }

    const codeExists = usersState.some(
      (u) => u.employeeCode.toUpperCase() === input.employeeCode.trim().toUpperCase()
    );
    if (codeExists) {
      throw new Error(`Mã nhân viên "${input.employeeCode}" đã tồn tại.`);
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const newUser: User = {
      id: `user-${Date.now()}`,
      employeeCode: input.employeeCode.trim().toUpperCase(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      role: input.role,
      department: input.department.trim(),
      position: input.position.trim(),
      status: input.status ?? 'active',
      avatarColor: input.avatarColor || randomColor,
      createdAt: now,
      updatedAt: now,
    };

    usersState.unshift(newUser);
    return newUser;
  },

  async updateUser(input: UpdateUserInput): Promise<User> {
    await delay(300);
    const index = usersState.findIndex((u) => u.id === input.id);
    if (index === -1) throw new Error(`Không tìm thấy người dùng ID: ${input.id}`);

    const existing = usersState[index];

    // Kiểm tra trùng email nếu đổi email
    if (input.email && input.email.trim().toLowerCase() !== existing.email.toLowerCase()) {
      const emailExists = usersState.some(
        (u) => u.id !== input.id && u.email.toLowerCase() === input.email!.trim().toLowerCase()
      );
      if (emailExists) {
        throw new Error(`Email "${input.email}" đã được sử dụng bởi người dùng khác.`);
      }
    }

    // Kiểm tra trùng mã nhân viên
    if (input.employeeCode && input.employeeCode.trim().toUpperCase() !== existing.employeeCode.toUpperCase()) {
      const codeExists = usersState.some(
        (u) => u.id !== input.id && u.employeeCode.toUpperCase() === input.employeeCode!.trim().toUpperCase()
      );
      if (codeExists) {
        throw new Error(`Mã nhân viên "${input.employeeCode}" đã tồn tại.`);
      }
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const updated: User = {
      ...existing,
      ...input,
      employeeCode: input.employeeCode ? input.employeeCode.trim().toUpperCase() : existing.employeeCode,
      name: input.name ? input.name.trim() : existing.name,
      email: input.email ? input.email.trim().toLowerCase() : existing.email,
      phone: input.phone ? input.phone.trim() : existing.phone,
      department: input.department ? input.department.trim() : existing.department,
      position: input.position ? input.position.trim() : existing.position,
      updatedAt: now,
    };

    usersState[index] = updated;
    return updated;
  },

  async toggleLockUser(payload: LockUserPayload): Promise<{ id: Id; status: UserStatus; lockedReason?: string }> {
    await delay(300);
    const user = usersState.find((u) => u.id === payload.id);
    if (!user) throw new Error(`Không tìm thấy người dùng ID: ${payload.id}`);

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    if (user.status === 'locked') {
      // Mở khóa
      user.status = 'active';
      user.lockedReason = undefined;
      user.lockedAt = undefined;
    } else {
      // Khóa
      user.status = 'locked';
      user.lockedReason = payload.reason?.trim() || 'Khóa tài khoản bởi quản trị viên.';
      user.lockedAt = now;
    }

    user.updatedAt = now;
    return { id: user.id, status: user.status, lockedReason: user.lockedReason };
  },

  async deleteUser(id: Id): Promise<{ success: boolean; message?: string }> {
    await delay(300);
    const user = usersState.find((u) => u.id === id);
    if (!user) throw new Error(`Không tìm thấy người dùng ID: ${id}`);

    if (user.role === 'admin' && usersState.filter((u) => u.role === 'admin').length <= 1) {
      throw new Error('Không thể xóa tài khoản Quản trị viên duy nhất của hệ thống.');
    }

    usersState = usersState.filter((u) => u.id !== id);
    return { success: true, message: `Đã xóa tài khoản ${user.name}` };
  },
};
