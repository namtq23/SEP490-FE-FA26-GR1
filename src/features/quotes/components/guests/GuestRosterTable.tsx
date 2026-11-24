import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { GENDER_LABEL, SPECIAL_REQUEST_LABEL, type Guest } from '../../services/quotation-guests.api';
import { VisaServiceCell } from './VisaServiceCell';

/** Bảng đoàn (UC-D02) kèm cột dịch vụ visa (UC-D03): Sale sửa khách, nhân viên visa chọn dịch vụ. */
export function GuestRosterTable({
  quoteId,
  guests,
  canEditRoster,
  canEditVisa,
  onEdit,
  onRemove,
}: {
  quoteId: string;
  guests: Guest[];
  canEditRoster: boolean;
  canEditVisa: boolean;
  onEdit: (g: Guest) => void;
  onRemove: (g: Guest) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10 text-right">#</TableHead>
            <TableHead>Khách</TableHead>
            <TableHead>Hộ chiếu</TableHead>
            <TableHead>Loại visa (khách chọn)</TableHead>
            <TableHead>Dịch vụ visa</TableHead>
            <TableHead>Yêu cầu đặc biệt</TableHead>
            {canEditRoster && <TableHead className="w-24 text-right">Thao tác</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {guests.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-ink-3">
                Chưa có khách nào.
              </TableCell>
            </TableRow>
          )}
          {guests.map((g, i) => (
            <TableRow key={g.id}>
              <TableCell className="text-right tabular-nums">{i + 1}</TableCell>
              <TableCell>
                <span className="font-semibold text-ink">{g.fullName}</span>
                <span className="block text-caption text-ink-3">
                  {[g.nationalityName, g.gender && GENDER_LABEL[g.gender], g.dateOfBirth && formatDate(g.dateOfBirth)]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </span>
              </TableCell>
              <TableCell className="whitespace-normal">
                <span className="font-mono text-mono">{g.passportNumber ?? '—'}</span>
                {g.passportExpiresOn && (
                  <span className="block text-caption text-ink-3">Hết hạn {formatDate(g.passportExpiresOn)}</span>
                )}
                {g.passportWarning && <span className="block text-caption text-danger">{g.passportWarning}</span>}
              </TableCell>
              <TableCell>{g.visaTypeName ?? <span className="text-ink-3">—</span>}</TableCell>
              <TableCell className="whitespace-normal">
                <VisaServiceCell quoteId={quoteId} guest={g} editable={canEditVisa} />
              </TableCell>
              <TableCell className="whitespace-normal text-caption">
                {g.specialRequests.map((r) => SPECIAL_REQUEST_LABEL[r]).join(' · ') || '—'}
                {g.specialNote && <span className="block text-ink-3">{g.specialNote}</span>}
              </TableCell>
              {canEditRoster && (
                <TableCell className="text-right">
                  <Button size="icon" variant="ghost" onClick={() => onEdit(g)} aria-label={`Sửa ${g.fullName}`}>
                    <Pencil aria-hidden />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => onRemove(g)} aria-label={`Xoá ${g.fullName}`}>
                    <Trash2 aria-hidden />
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
