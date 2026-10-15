import type { HeadWork, ManagerWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';
import { CoveragePanel, PendingByDeptPanel, RevenuePanel } from '../../components/panels/HeadPanels';
import {
  ExpiringContractsPanel,
  MarkupAlertBanner,
  SharedRulesPanel,
} from '../../components/panels/ManagerSidePanels';
import { Panel } from '../../components/panels/Panel';
import { TaskCard, TaskList } from '../../components/TaskCard';

/** S04 — Quản lý: hàng đợi duyệt bộ phận · phiếu khảo sát chờ nhận xét · HĐ sắp hết hạn · đề xuất dùng chung · markup. */
export function ManagerWorkView({ work }: { work: ManagerWork }) {
  const empty = !work.queue.length && !work.reviews.length;
  return (
    <>
      <KpiRow kpis={work.kpis} />
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="flex flex-col gap-section-gap xl:col-span-2">
          {empty ? (
            <AllClear
              role="manager"
              description={`Hàng đợi duyệt ${work.departmentLabel} trống và không có phiếu khảo sát chờ nhận xét.`}
            />
          ) : (
            <>
              <TaskList
                id="queue"
                title={`Hàng đợi duyệt — ${work.departmentLabel}`}
                description="sắp theo thời gian chờ"
                tasks={work.queue}
                emptyText="Không có bảng giá nào chờ duyệt."
              />
              <TaskList id="reviews" title="Phiếu khảo sát chờ nhận xét" tasks={work.reviews} />
            </>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <ExpiringContractsPanel rows={work.expiring} />
          <SharedRulesPanel rows={work.sharedRules} />
          <MarkupAlertBanner alerts={work.markupAlerts} />
        </div>
      </div>
    </>
  );
}

/** S05 — Tổng quản: KPI toàn công ty · doanh thu & lãi gộp · độ phủ mùa kế · chờ bạn duyệt · bảng chờ duyệt mọi bộ phận. */
export function HeadWorkView({ work }: { work: HeadWork }) {
  return (
    <>
      <KpiRow kpis={work.kpis} />
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="flex flex-col gap-section-gap xl:col-span-2">
          <RevenuePanel work={work} />
          <CoveragePanel work={work} />
        </div>
        <div className="flex flex-col gap-4">
          <Panel id="to-approve" title="Chờ bạn duyệt">
            {work.sharedRules.length ? (
              <ul className="flex flex-col gap-2.5">
                {work.sharedRules.map((t) => (
                  <li key={t.id}>
                    <TaskCard task={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <AllClear role="department_head" description="Không có quy tắc dùng chung nào chờ duyệt." />
            )}
          </Panel>
          <PendingByDeptPanel rows={work.pendingByDept} />
        </div>
      </div>
    </>
  );
}
