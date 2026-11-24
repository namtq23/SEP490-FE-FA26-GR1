import { useState } from 'react';
import { readXlsx, readFileBuffer } from '@/lib/xlsx';
import { Button } from '@/components/ui/button';
import { parseGuestGrid } from './guest-import';
import s from './operations-styles';
export function VisaGuestImport({
  groupId,
  revision,
  save,
  pending,
}: {
  groupId: number;
  revision: number;
  save: (path: string, input: object) => Promise<unknown>;
  pending: boolean;
}) {
  const [rows, setRows] = useState<ReturnType<typeof parseGuestGrid>>([]);
  const [error, setError] = useState('');
  const [sourceRevision, setSourceRevision] = useState(revision);
  const [reading, setReading] = useState(false);
  return (
    <details className={s.card}>
      <summary>Nhập danh sách từ Excel</summary>
      <div className={s.actions}>
        <a className="text-primary underline" href="/demo/group-operations/MAU_KHACH_VISA.xlsx" download>
          Tải mẫu Excel
        </a>
        <label>
          Chọn file chuẩn hoá
          <input
            type="file"
            accept=".xlsx"
            disabled={reading || pending}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setRows([]);
              setError('');
              setReading(true);
              setSourceRevision(revision);
              try {
                if (file.size > 5242880) throw new Error('Tệp tối đa 5 MB');
                setRows(parseGuestGrid(await readXlsx(await readFileBuffer(file))));
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không đọc được tệp');
              } finally {
                setReading(false);
                e.target.value = '';
              }
            }}
          />
        </label>
      </div>
      {reading && <p role="status">Đang đọc danh sách…</p>}
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      {!!rows.length && (
        <>
          <div className={s.table}>
            <table>
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Quốc tịch</th>
                  <th>Hộ chiếu</th>
                  <th>Ngày sinh</th>
                  <th>Hồ sơ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.fullName}</td>
                    <td>{r.nationality || 'Thiếu'}</td>
                    <td>{r.profile.passportNumber || 'Thiếu'}</td>
                    <td>{r.profile.dateOfBirth || 'Thiếu'}</td>
                    <td>{r.documentNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>
            Thêm {rows.length} khách mới. Khách trùng sẽ bị chặn; dữ liệu thiếu được lưu để bổ sung.
          </p>
          <Button
            disabled={pending || reading || sourceRevision !== revision}
            onClick={async () => {
              if (
                await save(`/group-operations/${groupId}/guests/import`, {
                  revision: sourceRevision,
                  guests: rows,
                })
              )
                setRows([]);
            }}
          >
            Xác nhận nhập {rows.length} khách
          </Button>
          {sourceRevision !== revision && (
            <p role="alert">Phiếu đã thay đổi. Chọn lại file để kiểm tra trước khi nhập.</p>
          )}
        </>
      )}
    </details>
  );
}
