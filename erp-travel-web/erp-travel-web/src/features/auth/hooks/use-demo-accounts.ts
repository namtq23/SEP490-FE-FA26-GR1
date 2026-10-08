import { useQuery } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import { authKeys } from './auth-keys';

export const useDemoAccounts = () =>
  useQuery({ queryKey: authKeys.demoAccounts, queryFn: authService.listDemoAccounts });
