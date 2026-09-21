import type { Id } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type {
  ManagerDashboardService,
  ManagerDashboardData,
  ManagerRecentActivityItem,
} from './manager-dashboard.types';
import { managerDashboardFixture } from '../mocks/manager-dashboard.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));

// Deep clone mutable in-memory store
const currentData: ManagerDashboardData = JSON.parse(JSON.stringify(managerDashboardFixture));

export const managerDashboardMockService: ManagerDashboardService = {
  async getDashboardData(timeRange = 'week'): Promise<ManagerDashboardData> {
    await delay(200);

    // Dynamic adjustment based on timeRange
    const clone: ManagerDashboardData = JSON.parse(JSON.stringify(currentData));

    if (timeRange === 'month') {
      clone.summary.avgApprovalTurnaroundHours = 4.2;
      clone.summary.approvalRatePercent = 94.1;
    } else if (timeRange === 'quarter') {
      clone.summary.avgApprovalTurnaroundHours = 4.5;
      clone.summary.approvalRatePercent = 95.8;
    }

    return clone;
  },

  async quickApproveSheet(id: Id, comment = 'Đã duyệt trực tiếp qua Bảng điều khiển Manager'): Promise<{ success: boolean; id: Id; message: string }> {
    await delay(300);

    const sheetIndex = currentData.pendingApprovals.findIndex((item) => String(item.id) === String(id));
    if (sheetIndex === -1) {
      throw new Error(`Không tìm thấy bảng giá với mã ${id}`);
    }

    const sheet = currentData.pendingApprovals[sheetIndex];

    // Remove from pending
    currentData.pendingApprovals.splice(sheetIndex, 1);

    // Update KPI counts
    currentData.summary.pendingApprovalsCount = Math.max(0, currentData.summary.pendingApprovalsCount - 1);
    if (sheet.isUrgent) {
      currentData.summary.urgentApprovalsCount = Math.max(0, currentData.summary.urgentApprovalsCount - 1);
    }

    // Add to recent activity
    const newActivity: ManagerRecentActivityItem = {
      id: `act-${Date.now()}`,
      type: 'approved',
      title: 'Đã duyệt bảng giá (Duyệt nhanh)',
      actor: 'Trần Thị Bích',
      actorRole: 'Manager Lưu trú',
      timestamp: new Date().toISOString(),
      targetId: sheet.id,
      targetName: `${sheet.hotelName} (${sheet.sheetCode})`,
      note: comment,
      statusBadgeVariant: 'success',
    };

    currentData.recentActivities.unshift(newActivity);

    return {
      success: true,
      id,
      message: `Đã duyệt thành công bảng giá ${sheet.sheetCode} cho khách sạn ${sheet.hotelName}.`,
    };
  },

  async returnSheet(id: Id, reason: string): Promise<{ success: boolean; id: Id; message: string }> {
    await delay(300);

    const sheetIndex = currentData.pendingApprovals.findIndex((item) => String(item.id) === String(id));
    if (sheetIndex === -1) {
      throw new Error(`Không tìm thấy bảng giá với mã ${id}`);
    }

    const sheet = currentData.pendingApprovals[sheetIndex];

    // Remove from pending
    currentData.pendingApprovals.splice(sheetIndex, 1);

    // Update KPI counts
    currentData.summary.pendingApprovalsCount = Math.max(0, currentData.summary.pendingApprovalsCount - 1);
    if (sheet.isUrgent) {
      currentData.summary.urgentApprovalsCount = Math.max(0, currentData.summary.urgentApprovalsCount - 1);
    }

    // Add to recent activity
    const newActivity: ManagerRecentActivityItem = {
      id: `act-${Date.now()}`,
      type: 'returned',
      title: 'Đã hoàn trả bảng giá yêu cầu sửa',
      actor: 'Trần Thị Bích',
      actorRole: 'Manager Lưu trú',
      timestamp: new Date().toISOString(),
      targetId: sheet.id,
      targetName: `${sheet.hotelName} (${sheet.sheetCode})`,
      note: reason,
      statusBadgeVariant: 'danger',
    };

    currentData.recentActivities.unshift(newActivity);

    return {
      success: true,
      id,
      message: `Đã hoàn trả bảng giá ${sheet.sheetCode} về cho ${sheet.submittedBy.name} kèm góp ý.`,
    };
  },
};
