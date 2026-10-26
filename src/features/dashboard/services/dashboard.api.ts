import { httpClient } from '@/lib/http-client';
import type { DashboardService } from './dashboard.service';
import { authApi } from '@/features/auth/services/auth.api';
import { listQuotationRows } from '@/features/quotes/services/quotation-list.api';
import { today } from '@/lib/clock';
import { departuresLink, sellerWork } from '../utils/seller-work';
import { sellerKpis } from '../utils/work-kpis';
import { tasksSubtitle } from '../utils/task-helpers';

export const dashboardApi: DashboardService = {
  async myWork(period) {
    const session = await authApi.getSession();
    if (!session) throw new Error('Phiên đăng nhập đã hết — đăng nhập lại');
    if (session.user.role !== 'seller') return httpClient.get('/me/work', { period });
    const rows = await listQuotationRows({ ownerId: session.user.id });
    const day = today();
    const quotes = rows.map((row) => row.quote);
    const { todo, departures } = sellerWork(
      rows.map(({ quote, pricePerPaxUsd }) => ({ ...quote, pricePerPaxUsd })), day,
    );
    return {
      role: 'seller', subtitle: tasksSubtitle(todo.length), kpis: sellerKpis(quotes, day),
      todo, departures, departuresLink: departuresLink(day),
    };
  },
};
