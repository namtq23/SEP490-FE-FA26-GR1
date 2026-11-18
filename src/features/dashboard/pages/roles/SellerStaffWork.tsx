import { Link } from 'react-router';
import type { SellerWork, StaffWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';
import { CoveragePanel } from '../../components/panels/HeadPanels';
import { DeparturesPanel } from '../../components/panels/DeparturesPanel';
import { TaskList } from '../../components/TaskCard';

/** Số báo giá trong tháng: chỉ số duy nhất Sale cần nhìn ở đây — một dòng gọn thay cho hàng thẻ KPI. */
function QuoteCountLine({ work }: { work: SellerWork }) {
  const k = work.kpis.find((x) => x.key === 'quotes');
  if (!k || k.value === null) return null;
  const delta = k.previous !== null && k.previous !== undefined ? k.value - k.previous : null;
  return (
    <p className="-mt-2 text-body text-ink-2">
      {k.label}:{' '}
      <Link to={k.link ?? '/quotes'} className="font-semibold text-ink tabular-nums hover:underline">
        {k.value} báo giá
      </Link>
      {delta !== null && delta !== 0 && (
        <span className="text-caption text-ink-3">
          {' '}
          ({delta > 0 ? '+' : ''}
          {delta} so với kỳ trước)
        </span>
      )}
    </p>
  );
}

/** S02 — Sale: số báo giá tháng · Cần xử lý (nháp, đã gửi chờ phản hồi) · Đoàn sắp khởi hành. */
export function SellerWorkView({ work }: { work: SellerWork }) {
  return (
    <>
      <QuoteCountLine work={work} />
      <div className="grid items-start gap-section-gap xl:grid-cols-3">
        <div className="xl:col-span-2">
          {work.todo.length ? (
            <TaskList id="todo" title="Cần xử lý" tasks={work.todo} />
          ) : (
            <AllClear role="seller" description="Không có báo giá nháp hay báo giá chờ đối tác phản hồi." />
          )}
        </div>
        <DeparturesPanel rows={work.departures} link={work.departuresLink} />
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
