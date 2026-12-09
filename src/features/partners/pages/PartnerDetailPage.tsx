import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { isNotFound } from '@/lib/query';
import { USE_MOCK } from '@/lib/config';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { usePartner, usePartnerAccess, usePartnerMutation } from '../hooks/use-partners';
import { PartnerFormDialog } from '../components/PartnerFormDialog';
import { PartnerError } from '../components/PartnerError';
import { partnerUsage } from '../services/partners.types';
import { PartnerQuotations } from '../components/PartnerQuotations';
import { PartnerOwnerDialog } from '../components/PartnerOwnerDialog';
import { PartnerOwnerHistory } from '../components/PartnerOwnerHistory';
import s from '../components/PartnerUi.module.css';
import { partnerCountryName } from '../utils/partner-validation';

export function PartnerDetailPage() {
  const { partnerId } = useParams();
  const id = Number(partnerId);
  const query = usePartner(Number.isInteger(id) && id > 0 ? id : undefined);
  const remove = usePartnerMutation(id);
  const navigate = useNavigate();
  const { canWrite, canDelete, canAssign } = usePartnerAccess();
  const [editing, setEditing] = useState(false),
    [deleting, setDeleting] = useState(false),
    [assigning, setAssigning] = useState(false);
  useBreadcrumbLabel(query.data?.name ?? null);
  if (USE_MOCK) return <p>Danh bạ đối tác sử dụng tài khoản và dữ liệu API.</p>;
  if (!Number.isInteger(id) || id <= 0 || isNotFound(query.error))
    return <NotFoundPage message="Không tìm thấy đối tác." listTo="/partners" />;
  if (query.error) return <PartnerError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <p role="status">Đang tải đối tác…</p>;
  const p = query.data,
    used = partnerUsage(p) > 0;
  const cell = (label: string, value: string | null) => (
    <div className={s.field}>
      <span className={s.subtle}>{label}</span>
      <p>{value || '—'}</p>
    </div>
  );
  return (
    <div className={s.page}>
      <PageHeader
        code={p.code}
        title={p.name}
        description="Thông tin đại lý đối tác"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/partners">← Danh sách</Link>
            </Button>
            {canAssign && (
              <Button variant={canWrite ? 'outline' : 'default'} onClick={() => setAssigning(true)}>
                {p.owner ? 'Chuyển sale phụ trách' : 'Gán sale phụ trách'}
              </Button>
            )}
            {canWrite && <Button onClick={() => setEditing(true)}>Sửa đối tác</Button>}
          </>
        }
      />
      <section className={`${s.panel} ${s.grid}`} aria-label="Thông tin đối tác">
        {cell('Quốc gia', partnerCountryName(p.country))}
        {cell('Người liên hệ', p.contactName)}
        {cell('Email', p.email)}
        {cell('Điện thoại', p.phone)}
        {cell('Sale phụ trách', p.owner?.fullName ?? 'Chưa phân công')}
      </section>
      <PartnerQuotations key={p.id} partnerId={p.id} />
      {canAssign && <PartnerOwnerHistory partnerId={p.id} />}
      <section className={s.panel} aria-label="Liên kết sử dụng">
        <h2>Lịch sử liên kết</h2>
        <p>
          {p.quotationCount} phiên bản báo giá liên kết · {p.requestCount} yêu cầu tour · {p.restrictionCount}{' '}
          hạn chế dịch vụ
        </p>
        {used && <p className={s.subtle}>Đối tác đang được sử dụng; bản ghi được giữ để bảo toàn lịch sử.</p>}
      </section>
      {canDelete && (
        <div className={s.actions}>
          <Button
            variant="outline"
            disabled={used}
            title={used ? 'Không xoá đối tác đã có dữ liệu liên kết' : undefined}
            onClick={() => setDeleting(true)}
          >
            Xoá đối tác chưa sử dụng
          </Button>
        </div>
      )}
      {editing && <PartnerFormDialog partner={p} close={() => setEditing(false)} />}
      {assigning && <PartnerOwnerDialog partner={p} close={() => setAssigning(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={(open) => {
          if (!remove.isPending) setDeleting(open);
        }}
        title={`Xoá đối tác ${p.code}?`}
        description="Chỉ Quản trị được xoá bản ghi chưa có báo giá, yêu cầu hoặc hạn chế dịch vụ. Thao tác này không thể hoàn tác."
        confirmLabel="Xoá đối tác"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(
            { kind: 'delete' },
            {
              onSuccess: () => {
                setDeleting(false);
                toast.success('Đã xoá đối tác chưa sử dụng');
                void navigate('/partners');
              },
            },
          )
        }
      >
        <PartnerError error={remove.error} />
      </ConfirmDialog>
    </div>
  );
}
