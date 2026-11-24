import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Detail, Request, Rate } from './types';
import { labels } from './types';
import s from './operations-styles';
import { RequestHistory } from './RequestHistory';
import { TransportPicker } from './TransportPicker';
import { TransportSummary } from './TransportSummary';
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
  const buttons: string[] = [];
  if (seller && req.status === 'DRAFT') buttons.push('SUBMITTED');
  if (staff && ['SUBMITTED', 'NEEDS_INFO'].includes(req.status)) buttons.push('ACCEPTED');
  if (staff && ['SUBMITTED', 'ACCEPTED', 'PROCESSING'].includes(req.status)) buttons.push('NEEDS_INFO');
  if (staff && req.status === 'ACCEPTED') buttons.push('PROCESSING');
  if (staff && req.status === 'PROCESSING') buttons.push('COMPLETED');
  if (seller && !closed) buttons.push('CANCELLED');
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
        Người phụ trách #{req.assignedTo} · Lần cập nhật {req.revision}
      </p>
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
          {req.kind === 'TRANSPORT' && (
            <TransportPicker
              groupId={group.id}
              value={details.transportAssignments ?? []}
              onChange={(transportAssignments) => setDetails({ ...details, transportAssignments })}
              pending={pending}
            />
          )}
          <Button
            disabled={
              pending ||
              !body.trim() ||
              (req.kind === 'TRANSPORT' &&
                (!details.transportAssignments?.length ||
                  details.transportAssignments.some(
                    (a) => !a.pickupTime || !a.pickupPoint.trim() || !a.dropoffPoint.trim(),
                  )))
            }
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
        {seller && ['ACCEPTED', 'NEEDS_INFO'].includes(req.status) && !req.customerConfirmed && (
          <Button
            disabled={
              pending || (req.kind === 'VISA' && (!req.details.rateId || !req.details.guestIds.length))
            }
            onClick={() => void send({ action: 'CONFIRM' })}
          >
            Partner đã đồng ý
          </Button>
        )}
        {buttons.map((status) => (
          <Button
            key={status}
            variant={status === 'CANCELLED' ? 'outline' : 'default'}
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
