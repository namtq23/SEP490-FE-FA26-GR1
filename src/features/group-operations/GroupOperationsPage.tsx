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
import { CreateCustomerGroup } from './CreateCustomerGroup';
import { PriceTabs, type PriceTabDef } from '@/features/price-sheets/components/shared/PriceTabs';
import { isGroupSeller, isVisaTransport } from './role-access';
import type { Group, Detail, Staff, Rate, Options, QueueRequest } from './types';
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
  const options = useQuery({
    queryKey: [...key, 'options'],
    queryFn: () => httpClient.get<Options>('/group-operations/options'),
    enabled: seller,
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
      const result = await mutation.mutateAsync({ path, input, method });
      if (path === '/customer-groups' && result && typeof result === 'object' && 'id' in result)
        select(Number(result.id));
      return result;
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
  const active = (req: QueueRequest) =>
    req.kind === 'VISA' && !['COMPLETED', 'CANCELLED'].includes(req.status);
  const requests = (queue.data ?? []).filter((r) =>
    filter === 'ALL' || filter === 'OPEN' ? filter === 'ALL' || active(r) : r.kind === filter,
  );
  const waiting = (queue.data ?? []).filter((r) => ['SUBMITTED', 'NEEDS_INFO'].includes(r.status)).length;
  const selectedRequest = Number(params.get('request'));
  const loadedGroupId = d?.id;
  useEffect(() => {
    if (loadedGroupId === id) detailSection.current?.scrollIntoView({ block: 'start' });
  }, [id, loadedGroupId, selectedRequest, tab]);
  const visibleRequests =
    d?.requests.filter((r) => seller || !selectedRequest || r.id === selectedRequest) ?? [];
  const view = params.get('view') ?? 'request';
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
              {seller && d.canSell && !hasVisa && (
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
              {!visaRequests.length && !(seller && d.canSell && !hasVisa) && (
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
      {(groups.error || queue.error || detail.error || options.error || rates.error) && (
        <p role="alert" className={s.error}>
          {(groups.error || queue.error || detail.error || options.error || rates.error)?.message}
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
                  <h2>Đoàn gắn với báo giá của tôi</h2>
                  <div className={s.table}>
                    <table>
                      <thead>
                        <tr>
                          <th>Đoàn khách</th>
                          <th>Partner</th>
                          <th>Báo giá</th>
                          <th>Khởi hành</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {groups.data?.map((g) => (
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
                                'Cần gắn báo giá'
                              )}
                            </td>
                            <td>{g.startDate}</td>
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
                  {groups.isPending && <p>Đang tải…</p>}
                  {groups.data?.length === 0 && <p>Chưa có đoàn. Chọn báo giá đã chốt để tạo đoàn khách.</p>}
                </section>
                <CreateCustomerGroup options={options.data} save={save} pending={mutation.isPending} />
              </>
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
              <PriceTabs
                label="Nội dung đoàn"
                value={detailTabs.some((t) => t.value === view) ? view : 'request'}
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
