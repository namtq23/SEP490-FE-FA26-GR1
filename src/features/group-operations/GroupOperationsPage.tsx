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
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { GroupList, GroupViewToggle } from './GroupList';
import { GroupFeedbackPanel } from './GroupFeedbackPanel';
import { GroupStatusPanel } from './GroupStatusPanel';
import { isGroupClosed, showsFeedback, type GroupStatus } from './group-status';
import { PriceTabs, type PriceTabDef } from '@/features/price-sheets/components/shared/PriceTabs';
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
    // Giữ bộ lọc / chế độ xem của danh sách khi mở và đóng chi tiết đoàn.
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const k of ['group', 'request', 'tab', 'view']) next.delete(k);
      if (group) next.set('group', String(group));
      if (group && request) next.set('request', String(request));
      return next;
    });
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
  const setGroupStatus = async (groupId: number, to: GroupStatus, reason?: string) =>
    (await save(`/group-operations/${groupId}/status`, reason ? { to, reason } : { to })) !== null;
  const openFeedback = () => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', 'feedback');
      return next;
    });
    feedbackSection.current?.scrollIntoView({ block: 'start' });
  };
  const active = (req: QueueRequest) =>
    req.kind === 'VISA' && !['COMPLETED', 'CANCELLED'].includes(req.status);
  const requests = (queue.data ?? []).filter((r) =>
    filter === 'ALL' || filter === 'OPEN' ? filter === 'ALL' || active(r) : r.kind === filter,
  );
  const waiting = (queue.data ?? []).filter((r) => ['SUBMITTED', 'NEEDS_INFO'].includes(r.status)).length;
  const selectedRequest = Number(params.get('request'));
  const loadedGroupId = d?.id;
  const wantsFeedback = params.get('tab') === 'feedback';
  useEffect(() => {
    if (loadedGroupId !== id) return;
    (wantsFeedback ? feedbackSection : detailSection).current?.scrollIntoView({ block: 'start' });
  }, [id, loadedGroupId, selectedRequest, tab, wantsFeedback]);
  const visibleRequests =
    d?.requests.filter((r) => seller || !selectedRequest || r.id === selectedRequest) ?? [];
  const view = params.get('view');
  const setView = (next: string) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set('view', next);
        return p;
      },
      { replace: true },
    );
  const hasVisa = !!d?.requests.some((r) => r.kind === 'VISA');
  // Tài liệu chỉ mở cho người đã nhận phiếu visa; phiếu mở chưa nhận thì chưa xem tài liệu.
  const showDocuments =
    seller || !!d?.requests.some((r) => r.kind === 'VISA' && r.assignedTo === Number(user?.id));
  const documents = useQuery({
    queryKey: ['group-operations', String(Number(user?.id)), 'documents', id],
    queryFn: () => httpClient.get<unknown[]>(`/group-operations/${id}/documents`),
    enabled: !!id && showDocuments,
    refetchInterval: 15000,
  });
  const renderPanel = (req: Detail['requests'][number]) => (
    <RequestPanel
      key={req.id}
      group={d!}
      req={req}
      actor={Number(user?.id)}
      pending={mutation.isPending}
      rates={rates.data ?? []}
      act={(requestId, input) => save(`/group-operation-requests/${requestId}/actions`, input)}
    />
  );
  const visaRequests = visibleRequests.filter((req) => req.kind === 'VISA');
  // Nhân viên visa đã nhận phiếu thì việc chính là nhập hồ sơ khách: mở thẳng tab đó.
  const defaultView =
    !seller && visaRequests.some((r) => ['ACCEPTED', 'NEEDS_INFO'].includes(r.status)) ? 'guests' : 'request';
  const transportRequests = visibleRequests.filter((req) => req.kind === 'TRANSPORT');
  const detailTabs: PriceTabDef[] = !d
    ? []
    : [
        {
          value: 'request',
          label: 'Phiếu visa',
          keepMounted: true,
          content: (
            <div className={s.tabPanel}>
              {seller && d.canSell && !isGroupClosed(d.status) && !hasVisa && (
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
              )}
              {visaRequests.map(renderPanel)}
              {!visaRequests.length && !(seller && d.canSell && !isGroupClosed(d.status) && !hasVisa) && (
                <p className={s.notice}>
                  {seller ? 'Chưa có phiếu visa.' : 'Không có phiếu visa được giao trong đoàn này.'}
                </p>
              )}
            </div>
          ),
        },
        ...(!seller && hasVisa
          ? [
              {
                value: 'guests',
                label: 'Hồ sơ khách',
                count: d.guests.length,
                keepMounted: true,
                content: (
                  <div className={s.tabPanel}>
                    {d.requests
                      .filter((r) => r.kind === 'VISA')
                      .map((req) => (
                        <VisaWorkspace
                          key={req.id}
                          group={d}
                          req={req}
                          rates={rates.data ?? []}
                          save={save}
                          pending={mutation.isPending}
                          onPrepared={() => {
                            setView('request');
                            detailSection.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                          }}
                        />
                      ))}
                  </div>
                ),
              },
            ]
          : []),
        ...(showDocuments
          ? [
              {
                value: 'documents',
                label: 'Tài liệu',
                count: documents.data?.length,
                keepMounted: true,
                content: (
                  <PartnerDocuments
                    key={'documents' + d.id}
                    groupId={d.id}
                    seller={seller}
                    actor={Number(user?.id)}
                  />
                ),
              },
            ]
          : []),
        ...(transportRequests.length
          ? [
              {
                value: 'transport',
                label: 'Xe',
                count: transportRequests.length,
                content: <div className={s.tabPanel}>{transportRequests.map(renderPanel)}</div>,
              },
            ]
          : []),
      ];
  return (
    <main className={s.page}>
      <PageHeader
        title={seller ? 'Đoàn khách' : 'Yêu cầu Visa'}
        description={seller ? 'Đoàn tạo ra khi khách xác nhận báo giá' : 'Phiếu visa được giao cho tôi'}
        actions={
          <>
            {seller && !id && <GroupViewToggle />}
            <Button variant="outline" onClick={() => void cache.invalidateQueries({ queryKey: key })}>
              <RefreshCw aria-hidden /> Làm mới
            </Button>
          </>
        }
      />
      {!seller && (
        <nav className={s.actions} aria-label="Khu vực công việc">
          <Button variant={tab === 'work' ? 'default' : 'outline'} onClick={() => setTab('work')}>
            Yêu cầu được giao
          </Button>
          <Button variant={tab === 'rates' ? 'default' : 'outline'} onClick={() => setTab('rates')}>
            Bảng giá visa nội bộ
          </Button>
        </nav>
      )}
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      {(queue.error || detail.error || rates.error) && (
        <p role="alert" className={s.error}>
          {(queue.error || detail.error || rates.error)?.message}
        </p>
      )}
      {tab === 'rates' && !seller ? (
        <InternalVisaPricePanel section="sheets" />
      ) : (
        <>
          {!id &&
            (seller ? (
              <GroupList
                groups={groups.data}
                isLoading={groups.isPending}
                error={groups.error}
                onRetry={() => void groups.refetch()}
                onOpen={(g) => select(g)}
                actorId={Number(user?.id)}
                pending={mutation.isPending}
                changeStatus={setGroupStatus}
              />
            ) : (
              <section className={s.card}>
                <div className={s.toolbar}>
                  <h2>
                    Hàng đợi của tôi
                    {waiting > 0 && <span className={s.badge}> {waiting} phiếu chờ nhận việc</span>}
                  </h2>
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
                          <td>
                            {r.kind === 'VISA' ? 'Visa' : 'Xe'}
                            {r.assignedTo === null && (
                              <p className={s.muted} title="Ai trong bộ phận nhận việc trước thì phụ trách">
                                Phiếu chung
                              </p>
                            )}
                          </td>
                          <td>{r.details.deadline}</td>
                          <td>{labels[r.status]}</td>
                          <td className={s.actions}>
                            {['SUBMITTED', 'NEEDS_INFO'].includes(r.status) && (
                              <Button
                                size="sm"
                                disabled={mutation.isPending}
                                onClick={async () => {
                                  if (
                                    await save(`/group-operation-requests/${r.id}/actions`, {
                                      action: 'STATUS',
                                      status: 'ACCEPTED',
                                      body: 'Nhận việc',
                                      revision: r.revision,
                                    })
                                  )
                                    select(r.groupId, r.id);
                                }}
                              >
                                Nhận việc
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => select(r.groupId, r.id)}>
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
              {/* Một khối đầu trang: tên đoàn + partner/ngày + trạng thái + liên kết (trước là 2 card). */}
              <GroupStatusPanel
                key={'status' + d.id}
                ref={detailSection}
                group={d}
                canAct={seller && d.canSell}
                pending={mutation.isPending}
                changeStatus={(to, reason) => setGroupStatus(id, to, reason)}
                onOpenFeedback={openFeedback}
                title={d.name}
                subtitle={
                  <span className={s.headerMeta}>
                    <span>{d.partnerName}</span>
                    <span>
                      {d.startDate} → {d.endDate}
                    </span>
                    <span>{d.guests.length} khách</span>
                  </span>
                }
                headerActions={
                  <>
                    {d.quotationId && seller && (
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/quotes/${d.quotationId}`}>
                          Báo giá {d.quotationNumber} · v{d.versionNumber}
                        </Link>
                      </Button>
                    )}
                    {seller && (
                      <Button size="sm" variant="outline" asChild>
                        <Link to={d.quotationId ? `/quotes/${d.quotationId}/program` : `/tours/${d.tourId}`}>
                          Chương trình đoàn
                        </Link>
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => select(0)}>
                      Về danh sách
                    </Button>
                  </>
                }
              />
              {seller && showsFeedback(d.status) && <GroupFeedbackPanel ref={feedbackSection} group={d} />}
              <PriceTabs
                label="Nội dung đoàn"
                value={
                  detailTabs.some((t) => t.value === view)
                    ? view!
                    : detailTabs.some((t) => t.value === defaultView)
                      ? defaultView
                      : 'request'
                }
                onValueChange={setView}
                tabs={detailTabs}
              />
            </>
          )}
        </>
      )}
    </main>
  );
}
