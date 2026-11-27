// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { DEFAULT_PERMISSION_MATRIX } from '@/lib/permission-matrix';
import type { User } from '@/features/admin/services/user.types';
import { AuthContext, type AuthContextValue } from './auth-context';
import { usePermissions } from './use-permissions';

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    permissionMatrix: null,
    permissionCodes: null,
    isLoading: false,
    signedOut: false,
    login: vi.fn(),
    loginAs: vi.fn(),
    logout: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    ...overrides,
  };
}

function wrapperWith(value: AuthContextValue) {
  return ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

describe('usePermissions', () => {
  it('returns the signed-out landing (/login) and codes when there is no user', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: wrapperWith(authValue({ permissionCodes: null })),
    });
    expect(result.current.user).toBeNull();
    expect(result.current.landing).toBe('/login');
    expect(result.current.codes).toBeNull();
    expect(result.current.can('my_work.view')).toBe(false);
  });

  it('derives can() and landing from the default matrix for a signed-in admin', () => {
    const admin = { id: 'u-quan', role: 'admin' } as User;
    const { result } = renderHook(() => usePermissions(), {
      wrapper: wrapperWith(authValue({ user: admin, permissionMatrix: DEFAULT_PERMISSION_MATRIX })),
    });
    expect(result.current.user).toBe(admin);
    expect(result.current.can('admin.view')).toBe(true);
    expect(result.current.landing).toBe('/');
    expect(result.current.matrix).toBe(DEFAULT_PERMISSION_MATRIX);
  });

  it('falls back to the first still-visible destination when the matrix hides "my work"', () => {
    const seller = { id: 'u-thuha', role: 'seller' } as User;
    const matrix = {
      ...DEFAULT_PERMISSION_MATRIX,
      seller: { ...DEFAULT_PERMISSION_MATRIX.seller, my_work: 'none' as const },
    };
    const { result } = renderHook(() => usePermissions(), {
      wrapper: wrapperWith(authValue({ user: seller, permissionMatrix: matrix })),
    });
    expect(result.current.landing).toBe('/quotes');
  });

  it('exposes BE permission codes untouched when provided', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: wrapperWith(authValue({ permissionCodes: ['user.admin', 'catalog.manage'] })),
    });
    expect(result.current.codes).toEqual(['user.admin', 'catalog.manage']);
  });
});
