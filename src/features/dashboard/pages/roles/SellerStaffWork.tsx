import type { SellerWork, StaffWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';
import { CoveragePanel } from '../../components/panels/HeadPanels';
import { DeparturesPanel } from '../../components/panels/DeparturesPanel';
import { TaskGroups, TaskList } from '../../components/TaskCard';
import { SellerQueues } from '../../components/SellerQueues';
import { SellerFinance, SellerReminders } from '../../components/SellerOverview';
import { SellerGroupsPanel } from '../../components/SellerGroupsPanel';

/** S02 — Sale: khối Báo giá (số tháng, cần xử lý) tách khỏi khối Đoàn (đếm theo trạng thái vận hành). */
export function SellerWorkView({ work }: { work: SellerWork }) {
  return (
    <>
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="xl:col-span-2">
          {work.queues ? (
            <SellerQueues queues={work.queues} />
          ) : work.todo.length ? (
            <TaskGroups id="todo" title="Cần xử lý" tasks={work.todo} />
          ) : (
            <AllClear role="seller" description="Không có báo giá nháp hay báo giá chờ đối tác phản hồi." />
          )}
        </div>
        <div className="flex flex-col gap-section-gap">
          {work.monthlyFinance && <SellerFinance finance={work.monthlyFinance} />}
          <SellerGroupsPanel />
          {work.reminders && <SellerReminders reminders={work.reminders} />}
          <DeparturesPanel rows={work.departures} link={work.departuresLink} />
        </div>
      </div>
    </>
  );
}

/** S03 — Nhân viên giá: bị trả về · nháp dở · HĐ chưa có giá mùa mới · độ phủ mùa hiện tại. */
export function StaffWorkView({ work }: { work: StaffWork }) {
  const empty = !work.todo.length && !work.missing.length;
  return (
    <>
      <KpiRow kpis={work.kpis} />
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="flex flex-col gap-section-gap xl:col-span-2">
          {empty ? (
            <AllClear
              role="staff"
              description="Không có bảng giá bị trả về, nháp dở hay HĐ thiếu giá mùa mới."
            />
          ) : (
            <>
              <TaskList
                id="todo"
                title="Cần xử lý"
                tasks={work.todo}
                emptyText="Không có bảng giá bị trả về hay nháp dở."
              />
              <TaskList id="missing" title="HĐ chưa có giá mùa mới" variant="label" tasks={work.missing} />
            </>
          )}
        </div>
        <CoveragePanel work={work} compact />
      </div>
    </>
  );
}
