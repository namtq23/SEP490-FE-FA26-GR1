import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { httpClient, HttpError } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ForbiddenPage } from '@/app/pages/ForbiddenPage';
import { RequestPanel } from './RequestPanel';
import { InternalVisaPricePanel } from '@/features/transport-pricing/InternalVisaPricePanel';
import { RequestForm } from './OperationsForms';
import { PartnerDocuments } from './PartnerDocuments';
import { VisaWorkspace } from './VisaWorkspace';
import { StatusBadge } from '@/components/common/StatusBadge';
import { GroupBoard } from './GroupBoard';
import { GroupFeedbackPanel } from './GroupFeedbackPanel';
import { GroupStatusPanel } from './GroupStatusPanel';
import { isGroupClosed, showsFeedback, type GroupStatus } from './group-status';
import { isGroupSeller, isVisaTransport } from './role-access';
import type { Group, Detail, Staff, Rate, QueueRequest } from './types';
import { labels } from './types';
import s from './operations-styles';
type Mode = 'seller' | 'operations';
export function GroupOperationsPage() {
  const { user } = usePermissions();
  const [params] = useSearchParams();
  return (
    <Navigate
      replace
      to={`${isGroupSeller(user) ? '/customer-groups' : isVisaTransport(user) ? '/visa-transport' : '/403'}${params.size ? '?' + params.toString() : ''}`}
    />
  );
}
export function CustomerGroupsPage() {
  const { user } = usePermissions();
  return isGroupSeller(user) ? <Workspace mode="seller" /> : <ForbiddenPage />;
}
export function VisaTransportPage() {
  const { user } = usePermissions();
  return isVisaTransport(user) ? <Workspace mode="operations" /> : <ForbiddenPage />;
}
function Workspace({ mode }: { mode: Mode }) {
  const seller = mode === 'seller';
  const { user } = usePermissions();
  const [params, setParams] = useSearchParams();
  const id = Number(params.get('group')) || 0;
  const [tab, setTab] = useState('work');
  const [filter, setFilter] = useState('OPEN');
  const [view, setView] = useState<'list' | 'board'>('list');
  const [groupFilter, setGroupFilter] = useState<'ACTIVE' | 'ALL' | GroupStatus>('ACTIVE');
  const feedbackSection = useRef<HTMLElement>(null);
  const [error, setError] = useState('');
  const detailSection = useRef<HTMLElement>(null);
  const cache = useQueryClient();
  const key = ['group-operations', user?.id];
  const groups = useQuery({
    queryKey: [...key, 'list'],
    queryFn: () => httpClient.get<Group[]>('/group-operations'),
    enabled: seller,
    refetchInterval: 15000,
  });
  const queue = useQuery({
    queryKey: [...key, 'queue'],
    queryFn: () => httpClient.get<QueueRequest[]>('/visa-transport/requests'),
    enabled: !seller,
    refetchInterval: 15000,
  });
  const detail = useQuery({
    queryKey: [...key, id],
    queryFn: () => httpClient.get<Detail>(`/group-operations/${id}`),
    enabled: !!id,
    refetchInterval: 15000,
  });
  const staff = useQuery({
    queryKey: [...key, 'staff'],
    queryFn: () => httpClient.get<Staff[]>('/group-operations/staff'),
    enabled: seller,
  });
  const rates = useQuery({
    queryKey: [...key, 'rates'],
    queryFn: () => httpClient.get<Rate[]>('/group-operations/visa-rates'),
  });
  const mutation = useMutation({
    mutationFn: ({
      path,
      input,
      method = 'post',
    }: {
      path: string;
      input: object;
      method?: 'post' | 'patch' | 'delete';
    }) =>
      method === 'delete'
        ? httpClient.delete<unknown>(path)
        : method === 'patch'
          ? httpClient.patch<unknown>(path, input)
          : httpClient.post<unknown>(path, input),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  const select = (group: number, request?: number) => {
    if (group && group === id) detailSection.current?.scrollIntoView({ block: 'start' });
    setParams(group ? { group: String(group), ...(request ? { request: String(request) } : {}) } : {});
    setError('');
  };
  const save = async (path: string, input: object, method: 'post' | 'patch' | 'delete' = 'post') => {
    setError('');
    try {
      return await mutation.mutateAsync({ path, input, method });
    } catch (e) {
      const messages =
        e instanceof HttpError && Array.isArray(e.details)
          ? e.details.flatMap((d) =>
              typeof d === 'object' && d !== null && 'message' in d && typeof d.message === 'string'
                ? [d.message]
                : [],
            )
          : [];
      setError(messages.length ? messages.join(' · ') : e instanceof Error ? e.message : 'Không lưu được');
      return null;
    }
  };
  const d = detail.data;
  const changeStatus = async (to: GroupStatus, reason?: string) =>
    (await save(`/group-operations/${id}/status`, reason ? { to, reason } : { to })) !== null;
  const openFeedback = () => {
    setParams({ group: String(id), tab: 'feedback' });
    feedbackSection.current?.scrollIntoView({ block: 'start' });
  };
  const visibleGroups = (groups.data ?? []).filter((g) =>
    groupFilter === 'ALL'
      ? true
      : groupFilter === 'ACTIVE'
        ? !isGroupClosed(g.status)
        : g.status === groupFilter,
  );
  const active = (req: QueueRequest) =>
    req.kind === 'VISA' && !['COMPLETED', 'CANCELLED'].includes(req.status);
  const requests = (queue.data ?? []).filter((r) =>
    filter === 'ALL' || filter === 'OPEN' ? filter === 'ALL' || active(r) : r.kind === filter,
  );
  const selectedRequest = Number(params.get('request'));
  const loadedGroupId = d?.id;
  const wantsFeedback = params.get('tab') === 'feedback';
  useEffect(() => {
    if (loadedGroupId !== id) return;
    (wantsFeedback ? feedbackSection : detailSection).current?.scrollIntoView({ block: 'start' });
  }, [id, loadedGroupId, selectedRequest, tab, wantsFeedback]);
  const visibleRequests =
    d?.requests.filter((r) => seller || !selectedRequest || r.id === selectedRequest) ?? [];
  return (
    <main className={s.page}>
      <header className={s.header}>
        <div>
          <h1>{seller ? 'Đoàn khách' : 'Yêu cầu Visa'}</h1>
        </div>
        <Button variant="outline" onClick={() => void cache.invalidateQueries({ queryKey: key })}>
          Làm mới
        </Button>
      </header>
      <nav className={s.actions} aria-label="Khu vực công việc">
        <Button variant={tab === 'work' ? 'default' : 'outline'} onClick={() => setTab('work')}>
          {seller ? 'Đoàn của tôi' : 'Yêu cầu được giao'}
        </Button>
        {!seller && (
          <Button variant={tab === 'rates' ? 'default' : 'outline'} onClick={() => setTab('rates')}>
            Bảng giá visa nội bộ
          </Button>
        )}
      </nav>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      {(groups.error || queue.error || detail.error || rates.error) && (
        <p role="alert" className={s.error}>
          {(groups.error || queue.error || detail.error || rates.error)?.message}
        </p>
      )}
      {tab === 'rates' && !seller ? (
        <InternalVisaPricePanel section="sheets" />
      ) : (
        <>
          {!id &&
            (seller ? (
              <>
                <section className={s.card}>
                  <div className={s.toolbar}>
                    <h2>Đoàn gắn với báo giá của tôi</h2>
                    <div className={s.actions}>
                      <label>
                        Lọc trạng thái
                        <select
                          value={groupFilter}
                          onChange={(e) => setGroupFilter(e.target.value as typeof groupFilter)}
                        >
                          <option value="ACTIVE">Đang vận hành</option>
                          <option value="PREPARING">Chuẩn bị</option>
                          <option value="RUNNING">Đang chạy</option>
                          <option value="AWAITING_FEEDBACK">Chờ feedback</option>
                          <option value="DONE">Hoàn tất</option>
                          <option value="CANCELLED">Huỷ</option>
                          <option value="ALL">Tất cả</option>
                        </select>
                      </label>
                      <Button
                        size="sm"
                        variant={view === 'list' ? 'default' : 'outline'}
                        aria-pressed={view === 'list'}
                        onClick={() => setView('list')}
                      >
                        Danh sách
                      </Button>
                      <Button
                        size="sm"
                        variant={view === 'board' ? 'default' : 'outline'}
                        aria-pressed={view === 'board'}
                        onClick={() => setView('board')}
                      >
                        Kanban
                      </Button>
                    </div>
                  </div>
                  {view === 'board' ? (
                    <GroupBoard groups={visibleGroups} onOpen={(g) => select(g)} />
                  ) : (
                    <div className={s.table}>
                      <table>
                        <thead>
                          <tr>
                            <th>Đoàn khách</th>
                            <th>Partner</th>
                            <th>Báo giá</th>
                            <th>Khởi hành</th>
                            <th>Trạng thái</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {visibleGroups.map((g) => (
                            <tr key={g.id}>
                              <td>
                                <strong>{g.name}</strong>
                                <p className={s.muted}>{g.tourName}</p>
                              </td>
                              <td>{g.partnerName}</td>
                              <td>
                                {g.quotationId ? (
                                  <Link className="text-primary underline" to={`/quotes/${g.quotationId}`}>
                                    {g.quotationNumber} · v{g.versionNumber}
                                  </Link>
                                ) : (
                                  '—'
                                )}
                              </td>
                              <td>{g.startDate}</td>
                              <td>
                                <StatusBadge entity="groupStatus" status={g.status} />
                              </td>
                              <td>
                                <Button
                                  size="sm"
                                  variant={id === g.id ? 'default' : 'outline'}
                                  onClick={() => select(g.id)}
                                >
                                  Mở đoàn
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {groups.isPending && <p>Đang tải…</p>}
                  {groups.data?.length === 0 && (
                    <p>Chưa có đoàn. Đoàn được tạo tự động khi khách xác nhận báo giá.</p>
                  )}
                  {!!groups.data?.length && !visibleGroups.length && <p>Không có đoàn theo bộ lọc.</p>}
                </section>
              </>
            ) : (
              <section className={s.card}>
                <div className={s.toolbar}>
                  <h2>Hàng đợi của tôi</h2>
                  <label>
                    Lọc yêu cầu
                    <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                      <option value="OPEN">Chưa hoàn tất</option>
                      <option value="VISA">Visa</option>
                      <option value="TRANSPORT">Lịch sử xe</option>
                      <option value="ALL">Tất cả, gồm phiếu đã đóng</option>
                    </select>
                  </label>
                </div>
                <div className={s.table}>
                  <table>
                    <thead>
                      <tr>
                        <th>Phiếu / đoàn</th>
                        <th>Loại</th>
                        <th>Hạn</th>
                        <th>Trạng thái</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {requests.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <strong>{r.details.title}</strong>
                            <p className={s.muted}>
                              {r.groupName} · {r.partnerName}
                            </p>
                          </td>
                          <td>{r.kind === 'VISA' ? 'Visa' : 'Xe'}</td>
                          <td>{r.details.deadline}</td>
                          <td>{labels[r.status]}</td>
                          <td>
                            <Button size="sm" onClick={() => select(r.groupId, r.id)}>
                              Mở xử lý
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {queue.isPending && <p>Đang tải…</p>}
                {queue.data && !requests.length && (
                  <p>Không có yêu cầu theo bộ lọc. Chỉ hiện phiếu đã gửi và được giao cho bạn.</p>
                )}
              </section>
            ))}
          {!!id && detail.isPending && <p role="status">Đang tải chi tiết đoàn…</p>}
          {!!id && detail.isError && (
            <p role="alert">
              Không tải được chi tiết đoàn.{' '}
              <Button variant="outline" onClick={() => void detail.refetch()}>
                Thử lại
              </Button>
              <Button variant="ghost" onClick={() => select(0)}>
                Về danh sách
              </Button>
            </p>
          )}
          {d && (
            <>
              <section ref={detailSection} className={s.card}>
                <div className={s.toolbar}>
                  <h2>{d.name}</h2>
                  <Button variant="outline" onClick={() => select(0)}>
                    Về danh sách
                  </Button>
                </div>
                <p>
                  {d.partnerName} · {d.startDate} → {d.endDate}
                </p>
                <div className={s.actions}>
                  {d.quotationId && seller && (
                    <Button variant="outline" asChild>
                      <Link to={`/quotes/${d.quotationId}`}>
                        Mở báo giá {d.quotationNumber} · v{d.versionNumber}
                      </Link>
                    </Button>
                  )}
                  {seller && (
                    <Button variant="outline" asChild>
                      <Link to={d.quotationId ? `/quotes/${d.quotationId}/program` : `/tours/${d.tourId}`}>
                        Chương trình đoàn
                      </Link>
                    </Button>
                  )}
                </div>
              </section>
              <GroupStatusPanel
                key={'status' + d.id}
                group={d}
                canAct={seller && d.canSell}
                pending={mutation.isPending}
                changeStatus={changeStatus}
                onOpenFeedback={openFeedback}
              />
              {seller && showsFeedback(d.status) && (
                <GroupFeedbackPanel ref={feedbackSection} group={d} canManage={d.canSell} />
              )}
              {seller &&
                d.canSell &&
                !isGroupClosed(d.status) &&
                !d.requests.some((req) => req.kind === 'VISA') && (
                  <>
                    <section className={s.card} aria-label="Giao yêu cầu visa">
                      <h2>Giao yêu cầu visa</h2>
                      <RequestForm
                        key={d.id}
                        group={d}
                        staff={staff.data ?? []}
                        rates={rates.data ?? []}
                        save={save}
                        pending={mutation.isPending}
                      />
                    </section>
                  </>
                )}
              {seller && (
                <>
                  {visibleRequests
                    .filter((req) => req.kind === 'VISA')
                    .map((req) => (
                      <RequestPanel
                        key={req.id}
                        group={d}
                        req={req}
                        actor={Number(user?.id)}
                        pending={mutation.isPending}
                        rates={rates.data ?? []}
                        act={(requestId, input) =>
                          save(`/group-operation-requests/${requestId}/actions`, input)
                        }
                      />
                    ))}
                </>
              )}
              {(seller || d.requests.some((r) => r.kind === 'VISA')) && (
                <PartnerDocuments
                  key={'documents' + d.id}
                  groupId={d.id}
                  seller={seller}
                  actor={Number(user?.id)}
                />
              )}
              {!seller &&
                d.requests
                  .filter((r) => r.kind === 'VISA')
                  .map((req) => (
                    <VisaWorkspace
                      key={req.id}
                      group={d}
                      req={req}
                      rates={rates.data ?? []}
                      save={save}
                      pending={mutation.isPending}
                    />
                  ))}
              {!seller && (
                <>
                  {visibleRequests
                    .filter((req) => req.kind === 'VISA')
                    .map((req) => (
                      <RequestPanel
                        key={req.id}
                        group={d}
                        req={req}
                        actor={Number(user?.id)}
                        pending={mutation.isPending}
                        rates={rates.data ?? []}
                        act={(requestId, input) =>
                          save(`/group-operation-requests/${requestId}/actions`, input)
                        }
                      />
                    ))}
                </>
              )}
              {visibleRequests
                .filter((req) => req.kind === 'TRANSPORT')
                .map((req) => (
                  <RequestPanel
                    key={req.id}
                    group={d}
                    req={req}
                    actor={Number(user?.id)}
                    pending={mutation.isPending}
                    rates={rates.data ?? []}
                    act={(requestId, input) => save(`/group-operation-requests/${requestId}/actions`, input)}
                  />
                ))}
              {!visibleRequests.length && (
                <p className={s.notice}>
                  {seller ? 'Chưa có phiếu visa.' : 'Không có phiếu được giao trong đoàn này.'}
                </p>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
