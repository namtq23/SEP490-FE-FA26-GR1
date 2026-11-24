import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { editableServiceTypes } from '@/lib/permissions';
import { formatDate } from '@/lib/format';
import { useVisaWork } from '../hooks/use-quotation-guests';

/** UC-D03: hàng việc của nhân viên visa — đoàn đang "Chuẩn bị đoàn" còn khách chưa chọn dịch vụ visa. */
export function VisaWorkPage() {
  const { user } = usePermissions();
  const isVisaDept = !!user && (editableServiceTypes(user) ?? []).includes('visa');
  const work = useVisaWork(isVisaDept);

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Việc visa"
        description="Đoàn đang chuẩn bị còn khách chưa được chọn dịch vụ visa. Loại visa do khách chọn; bạn chọn dịch vụ của NCC visa."
      />
      {!isVisaDept ? (
        <Banner variant="info" title="Chỉ dành cho nhân viên bộ phận Xe–Visa" />
      ) : work.error ? (
        <Banner variant="danger" title="Chưa tải được hàng việc visa" detail={work.error.message} />
      ) : !work.data ? (
        <Skeleton className="h-48 w-full" />
      ) : work.data.length === 0 ? (
        <Banner variant="success" title="Không còn đoàn nào chờ cập nhật visa" />
      ) : (
        <div className="overflow-x-auto rounded-md border border-rule">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Báo giá</TableHead>
                <TableHead>Tour · Đối tác</TableHead>
                <TableHead>Ngày đi</TableHead>
                <TableHead className="text-right">Khách làm visa</TableHead>
                <TableHead className="text-right">Chưa chọn dịch vụ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {work.data.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>
                    <Link to={`/visa-work/${w.id}`} className="font-semibold text-primary-ink underline-offset-2 hover:underline">
                      {w.quotationNumber} · v{w.versionNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {w.tourName ?? '—'}
                    <span className="block text-caption text-ink-3">{w.partnerName ?? ''}</span>
                  </TableCell>
                  <TableCell>{formatDate(w.startDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{w.visaGuests}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums text-gold-ink">{w.visaPending}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
