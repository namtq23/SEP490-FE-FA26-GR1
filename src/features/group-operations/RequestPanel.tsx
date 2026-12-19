import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Detail, Request, Rate } from './types';
import { labels } from './types';
import s from './operations-styles';
import { RequestHistory } from './RequestHistory';
import { TransportSummary } from './TransportSummary';
import { bulkGuestActions, runBulk, undeliveredCount } from './bulk-guest-actions';
const actionLabels: Record<string, string> = {
  SUBMITTED: 'Gửi yêu cầu',
  ACCEPTED: 'Nhận việc',
  NEEDS_INFO: 'Yêu cầu bổ sung',
  PROCESSING: 'Bắt đầu xử lý',
  COMPLETED: 'Hoàn tất phiếu',
  CANCELLED: 'Huỷ phiếu',
};
export function RequestPanel({
  group,
  req,
  actor,
  pending,
  act,
}: {
  group: Detail;
  req: Request;
  actor: number;
  pending: boolean;
  act: (id: number, input: object) => Promise<unknown>;
  rates: Rate[];
}) {
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState(false);
  const [details, setDetails] = useState(req.details);
  const staff = actor === req.assignedTo;
  const seller = group.canSell;
  const closed = ['COMPLETED', 'CANCELLED'].includes(req.status);
  if (String(req.kind) === 'TRANSPORT')
    return (
      <details className={s.card}>
        <summary>Lịch sử xe · {req.details.title}</summary>
        <p>{labels[req.status]}</p>
        <TransportSummary details={req.details} />
        <RequestHistory messages={group.messages.filter((m) => m.requestId === req.id)} />
      </details>
    );
  const send = async (input: {
    action: string;
    status?: string;
    guestId?: number;
    details?: typeof details;
  }) => {
    const reasonRequired =
      input.action === 'COMMENT' ||
      input.action === 'DOCUMENT' ||
      input.action === 'AMEND' ||
      ['NEEDS_INFO', 'CANCELLED'].includes(input.status ?? '');
    if (reasonRequired && !body.trim()) return;
    const fallback =
      input.action === 'CONFIRM'
        ? 'Partner đã đồng ý danh sách và chi phí'
        : input.action === 'GUEST'
          ? 'Cập nhật hồ sơ khách'
          : (actionLabels[input.status ?? ''] ?? 'Cập nhật phiếu');
    const result = await act(req.id, { ...input, body: body.trim() || fallback, revision: req.revision });
    if (result) setBody('');
    return result;
  };
  // Bước chính của quy trình (nhận việc, xử lý, hoàn tất) đưa lên đầu phiếu để không phải cuộn tìm.
  // Phiếu mở: nhân viên Xe–Visa nào nhận việc trước thì phiếu gán cho người đó.
  const claimable = !seller && req.assignedTo === null && req.status === 'SUBMITTED';
  const primary: string[] = [];
  if (claimable || (staff && ['SUBMITTED', 'NEEDS_INFO'].includes(req.status))) primary.push('ACCEPTED');
  if (staff && req.status === 'ACCEPTED' && req.customerConfirmed) primary.push('PROCESSING');
  if (staff && req.status === 'PROCESSING') primary.push('COMPLETED');
  // Thao tác cần ghi lý do vào ô trao đổi nên giữ ở cuối, cạnh ô nhập.
  const buttons: string[] = [];
  if (staff && ['SUBMITTED', 'ACCEPTED', 'PROCESSING'].includes(req.status)) buttons.push('NEEDS_INFO');
  if (seller && !closed) buttons.push('CANCELLED');
  const canConfirm = seller && ['ACCEPTED', 'NEEDS_INFO'].includes(req.status) && !req.customerConfirmed;
  const confirmReady = !(req.kind === 'VISA' && (!req.details.rateId || !req.details.guestIds.length));
  const bulk = req.kind === 'VISA' && !closed ? bulkGuestActions(req, group.guests, staff, seller) : [];
  // Backend chỉ cho hoàn tất phiếu khi mọi khách đã được Seller bàn giao: khoá nút sẵn để khỏi bấm nhầm.
  const undelivered = req.kind === 'VISA' ? undeliveredCount(req, group.guests) : 0;
  const completeLock = undelivered ? `Chờ Seller bàn giao ${undelivered} khách` : undefined;
  const hint = claimable
    ? 'Phiếu mở, chưa có người nhận. Bấm “Nhận việc” để phụ trách phiếu này.'
    : staff
      ? {
          SUBMITTED: 'Phiếu mới được giao cho bạn. Bấm “Nhận việc” để bắt đầu.',
          NEEDS_INFO: 'Seller đã bổ sung hoặc đổi yêu cầu. Xem trao đổi bên dưới rồi nhận việc lại.',
          ACCEPTED: req.customerConfirmed
            ? 'Partner đã đồng ý danh sách và chi phí. Có thể bắt đầu xử lý.'
            : req.details.rateId
              ? 'Đã chuẩn bị danh sách và giá. Chờ seller xác nhận với partner.'
              : 'Tiếp theo: chọn khách và giá visa ở tab “Hồ sơ khách”.',
          PROCESSING: undelivered
            ? `Hồ sơ đã nộp. Ghi “Có kết quả” khi có e-visa. ${completeLock} rồi mới hoàn tất phiếu.`
            : 'Seller đã bàn giao visa cho cả đoàn. Hoàn tất phiếu.',
        }[req.status]
      : seller
        ? {
            DRAFT: 'Phiếu nháp. Gửi để nhân viên visa nhận việc.',
            SUBMITTED:
              req.assignedTo === null
                ? 'Phiếu đang mở cho cả bộ phận Xe–Visa, chờ một nhân viên nhận việc.'
                : 'Đang chờ nhân viên visa nhận việc.',
            ACCEPTED: req.customerConfirmed
              ? 'Nhân viên visa đang chuẩn bị xử lý.'
              : confirmReady
                ? 'Nhân viên visa đã chuẩn bị danh sách và giá. Xác nhận với partner.'
                : 'Đang chờ nhân viên visa chuẩn bị danh sách và giá.',
            NEEDS_INFO: 'Nhân viên visa cần bổ sung thông tin. Xem trao đổi bên dưới.',
            PROCESSING: 'Nhân viên visa đang xử lý hồ sơ.',
          }[req.status]
        : undefined;
  return (
    <section className={s.card} aria-label={req.kind === 'VISA' ? 'Phiếu visa' : 'Phiếu xe'}>
      <div className={s.toolbar}>
        <h2>
          {req.kind === 'VISA' ? 'Visa' : 'Xe'} · {req.details.title}
        </h2>
        <span className={s.badge}>{labels[req.status]}</span>
      </div>
      <p>
        Hạn cần hoàn thành: {req.details.deadline} · Partner:{' '}
        {req.customerConfirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
      </p>
      <p className={s.muted}>
        {req.assignedTo === null
          ? 'Phiếu mở · chưa có người nhận'
          : req.assignedTo === actor
            ? 'Bạn phụ trách phiếu này'
            : `Người phụ trách #${req.assignedTo}`}{' '}
        · Lần cập nhật {req.revision}
      </p>
      {(hint || primary.length > 0 || canConfirm || (seller && req.status === 'DRAFT')) && (
        <div className={s.nextStep} role="region" aria-label="Bước tiếp theo">
          <p>{hint}</p>
          <div className={s.actions}>
            {seller && req.status === 'DRAFT' && (
              <Button disabled={pending} onClick={() => void send({ action: 'STATUS', status: 'SUBMITTED' })}>
                Gửi yêu cầu visa
              </Button>
            )}
            {canConfirm && (
              <Button disabled={pending || !confirmReady} onClick={() => void send({ action: 'CONFIRM' })}>
                Partner đã đồng ý
              </Button>
            )}
            {primary.map((status) => (
              <Button
                key={status}
                disabled={pending || (status === 'COMPLETED' && !!completeLock)}
                title={status === 'COMPLETED' ? completeLock : undefined}
                onClick={() => void send({ action: 'STATUS', status })}
              >
                {actionLabels[status]}
              </Button>
            ))}
          </div>
        </div>
      )}
      {req.kind === 'VISA' ? (
        req.details.rateId ? (
          <p>
            {req.details.rateName || 'Chờ nhân viên visa chuẩn bị'} · {req.details.guestIds.length} khách ×{' '}
            {req.details.unitPrice ?? '—'} {req.details.currencyCode} ={' '}
            <strong>
              {req.details.totalAmount} {req.details.currencyCode}
            </strong>{' '}
            · Chi phí visa riêng
          </p>
        ) : (
          <p className={s.muted}>Chờ nhân viên visa chuẩn bị danh sách và chi phí.</p>
        )
      ) : (
        <TransportSummary details={req.details} />
      )}
      <p className="whitespace-pre-wrap">{req.details.requirements}</p>
      {bulk.length > 0 && (
        <div className={s.actions} role="group" aria-label="Cập nhật nhiều khách">
          {bulk.map((b) => (
            <Button
              key={b.status}
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => {
                void runBulk(act, req, b, body.trim() || 'Cập nhật nhiều khách').then((ok) => {
                  if (ok) setBody('');
                });
              }}
            >
              {b.label} · tất cả {b.guestIds.length} khách
            </Button>
          ))}
        </div>
      )}
      {req.kind === 'VISA' && (
        <div className={s.table}>
          <table>
            <thead>
              <tr>
                <th>Khách</th>
                <th>Hồ sơ đã nhận</th>
                <th>Tiến độ</th>
                <th>Cập nhật</th>
              </tr>
            </thead>
            <tbody>
              {group.guests
                .filter((g) => req.details.guestIds.includes(g.id))
                .map((g) => (
                  <tr key={g.id}>
                    <td>
                      {g.fullName}
                      <br />
                      {g.nationality}
                    </td>
                    <td>{g.documentNote || 'Chưa có ghi chú'}</td>
                    <td>{labels[g.visaStatus]}</td>
                    <td className={s.actions}>
                      {!closed && (
                        <>
                          {seller && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={pending || !body.trim()}
                              onClick={() => void send({ action: 'DOCUMENT', guestId: g.id })}
                            >
                              Ghi nhận bổ sung
                            </Button>
                          )}
                          {staff && g.visaStatus === 'MISSING' && (
                            <Button
                              size="sm"
                              disabled={pending || !!g.evisaMissingFields?.length}
                              title={g.evisaMissingFields?.join(', ')}
                              onClick={() => void send({ action: 'GUEST', guestId: g.id, status: 'READY' })}
                            >
                              Đủ hồ sơ
                            </Button>
                          )}
                          {staff && g.visaStatus === 'READY' && req.status === 'PROCESSING' && (
                            <Button
                              size="sm"
                              disabled={pending}
                              onClick={() =>
                                void send({ action: 'GUEST', guestId: g.id, status: 'PROCESSING' })
                              }
                            >
                              Xử lý khách
                            </Button>
                          )}
                          {staff && g.visaStatus === 'PROCESSING' && (
                            <Button
                              size="sm"
                              disabled={pending}
                              onClick={() =>
                                void send({ action: 'GUEST', guestId: g.id, status: 'RESULT_READY' })
                              }
                            >
                              Có kết quả
                            </Button>
                          )}
                          {seller && g.visaStatus === 'RESULT_READY' && (
                            <Button
                              size="sm"
                              disabled={pending}
                              onClick={() =>
                                void send({ action: 'GUEST', guestId: g.id, status: 'DELIVERED' })
                              }
                            >
                              Đã bàn giao
                            </Button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      <RequestHistory messages={group.messages.filter((m) => m.requestId === req.id)} />
      <label>
        Trao đổi nội bộ
        <textarea
          value={body}
          maxLength={2000}
          rows={3}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Nội dung bổ sung, lý do đổi hoặc yêu cầu còn thiếu…"
        />
      </label>
      {editing && (
        <div className={s.form}>
          <label>
            Hạn cần hoàn thành
            <input
              type="date"
              value={details.deadline}
              onChange={(e) => setDetails({ ...details, deadline: e.target.value })}
            />
          </label>
          <label>
            Yêu cầu mới
            <textarea
              value={details.requirements}
              onChange={(e) => setDetails({ ...details, requirements: e.target.value })}
            />
          </label>
          <Button
            disabled={pending || !body.trim()}
            onClick={() =>
              void send({ action: 'AMEND', details }).then((result) => {
                if (result) setEditing(false);
              })
            }
          >
            {req.status === 'DRAFT' ? 'Lưu phiếu nháp' : 'Gửi thay đổi, yêu cầu xác nhận lại'}
          </Button>
          <Button variant="outline" onClick={() => setEditing(false)}>
            Bỏ sửa
          </Button>
        </div>
      )}
      <div className={s.actions}>
        <Button
          variant="outline"
          disabled={pending || !body.trim()}
          onClick={() => void send({ action: 'COMMENT' })}
        >
          Gửi bình luận nội bộ
        </Button>
        {buttons.map((status) => (
          <Button
            key={status}
            variant="outline"
            title="Ghi lý do vào ô trao đổi trước"
            disabled={pending || (['NEEDS_INFO', 'CANCELLED'].includes(status) && !body.trim())}
            onClick={() => void send({ action: 'STATUS', status })}
          >
            {actionLabels[status]}
          </Button>
        ))}
        {seller && !closed && req.status !== 'SUBMITTED' && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => {
              setDetails(req.details);
              setEditing(!editing);
            }}
          >
            {req.status === 'DRAFT' ? 'Sửa phiếu nháp' : 'Đề nghị đổi yêu cầu'}
          </Button>
        )}
      </div>
    </section>
  );
}
