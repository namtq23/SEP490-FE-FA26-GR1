import { useState } from 'react';
import { readFileBuffer } from '@/lib/xlsx';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { readGuestWorkbook, guestImportPayload, type WorkbookGuest } from './guest-workbook';
import s from './operations-styles';
import { guestExtraFields } from './guest-import-fields';
import { importDuplicates } from './evisa-unique';
import type { Guest } from './types';
export function VisaGuestImport({
  groupId,
  guests,
  revision,
  save,
  pending,
}: {
  groupId: number;
  /** Khách đã có trong đoàn — để báo dòng trùng trước khi gửi. */
  guests: Guest[];
  revision: number;
  save: (path: string, input: object) => Promise<unknown>;
  pending: boolean;
}) {
  const [rows, setRows] = useState<WorkbookGuest[]>([]);
  const duplicates = importDuplicates(rows, guests);
  const [error, setError] = useState('');
  const [sourceRevision, setSourceRevision] = useState(revision);
  const [reading, setReading] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => setOpen(true)}>
        <FileSpreadsheet aria-hidden /> Nhập Excel
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (reading) return;
          setOpen(next);
          if (!next) {
            setRows([]);
            setError('');
          }
        }}
      >
        <DialogContent className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>Nhập danh sách khách từ Excel</DialogTitle>
            <DialogDescription>
              XLSX tối đa 20 MB · Tổng ảnh tối đa 12 MB · Mỗi ảnh dưới 2 MB. Khách trùng sẽ bị chặn.
            </DialogDescription>
          </DialogHeader>
          {/* Dialog render qua portal: bọc .bbk-group-page để giữ kiểu ô nhập và bảng của trang. */}
          <div className={`${s.page} m-0! min-h-0 max-w-none! gap-3! overflow-y-auto p-0!`}>
            <div className={s.actions}>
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
                      setRows(await readGuestWorkbook(await readFileBuffer(file)));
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
            <a className="text-primary underline" href="/demo/group-operations/MAU_KHACH_VISA.xlsx" download>
              Tải mẫu Excel
            </a>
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
                        <th>Ảnh hộ chiếu</th>
                        <th>Ảnh chân dung</th>
                        <th>Thông tin bổ sung</th>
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
                          <td>
                            {r.images?.passport ? (
                              <img
                                className={s.imageThumb}
                                src={r.images.passport.dataUrl}
                                alt={`Hộ chiếu ${r.fullName}`}
                              />
                            ) : (
                              'Chưa có'
                            )}
                          </td>
                          <td>
                            {r.images?.portrait ? (
                              <img
                                className={s.imageThumb}
                                src={r.images.portrait.dataUrl}
                                alt={`Chân dung ${r.fullName}`}
                              />
                            ) : (
                              'Chưa có'
                            )}
                          </td>
                          <td>
                            <details>
                              <summary>
                                {guestExtraFields.filter((f) => r.profile[f.key]).length} mục đã nhập
                              </summary>
                              <dl>
                                {guestExtraFields
                                  .filter((f) => r.profile[f.key])
                                  .map((f) => (
                                    <div key={f.key}>
                                      <dt>{f.label}</dt>
                                      <dd>
                                        {f.options?.find(([v]) => v === r.profile[f.key])?.[1] ||
                                          r.profile[f.key]}
                                      </dd>
                                    </div>
                                  ))}
                              </dl>
                            </details>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {duplicates.length > 0 && (
                  <div role="alert" className={s.error}>
                    <strong>Có {duplicates.length} dòng trùng — sửa file rồi chọn lại:</strong>
                    <ul className="mt-1 list-disc pl-5">
                      {duplicates.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className={s.muted}>
                  Thêm {rows.length} khách mới. Trùng số hộ chiếu (hoặc họ tên + quốc tịch + ngày sinh khi
                  chưa có hộ chiếu) với khách khác bị chặn; dữ liệu thiếu được lưu để bổ sung.
                </p>
                <Button
                  disabled={pending || reading || sourceRevision !== revision || duplicates.length > 0}
                  onClick={async () => {
                    if (
                      await save(`/group-operations/${groupId}/guests/import`, {
                        revision: sourceRevision,
                        guests: guestImportPayload(rows),
                      })
                    ) {
                      setRows([]);
                      setOpen(false);
                    }
                  }}
                >
                  Xác nhận nhập {rows.length} khách
                </Button>
                {sourceRevision !== revision && (
                  <p role="alert">Phiếu đã thay đổi. Chọn lại file để kiểm tra trước khi nhập.</p>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
