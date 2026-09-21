import { createContext, useContext } from 'react';
import type { UserSession } from '@/types/common';

export interface AuthContextValue {
  user: UserSession;
  setUser: (user: UserSession) => void;
}

export const defaultUser: UserSession = {
  id: 'u1',
  name: 'Nguyễn Văn A',
  email: 'staff.luutru@travelerp.vn',
  role: 'staff',
  department: 'Lưu trú',
};

export const AuthContext = createContext<AuthContextValue>({
  user: defaultUser,
  setUser: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
