import { useState, type ReactNode } from 'react';
import type { UserSession } from '@/types/common';
import { AuthContext, defaultUser } from './authContext';

export function AppProviders({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSession>(defaultUser);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
