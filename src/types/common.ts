export type Id = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}

export type Role = 'admin' | 'manager' | 'staff' | 'seller';

export interface UserSession {
  id: Id;
  name: string;
  email: string;
  role: Role;
  department?: string;
}
