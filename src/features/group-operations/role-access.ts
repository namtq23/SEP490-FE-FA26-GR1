import type { Department, Role } from '@/types/common';
export type OperationsAudience = { role: Role; department: Department | null };
export const isGroupSeller = (user: OperationsAudience | null | undefined) => user?.role === 'seller';
export const isVisaTransport = (user: OperationsAudience | null | undefined) =>
  user?.department === 'vehicle_visa' && ['staff', 'manager', 'department_head'].includes(user.role);
