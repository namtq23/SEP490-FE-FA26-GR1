import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/xlsx';
import s from './operations-styles';
interface Document {
  id: number;
  name: string;
  size: number;
  kind: string;
  createdAt: string;
  mimeType: string;
}
export function PartnerDocuments({
  groupId,
  seller,
  actor,
}: {
  groupId: number;
  seller: boolean;
  actor: number;
}) {
  const cache = useQueryClient();
  const key = ['group-operations', String(actor), 'documents', groupId];
  const docs = useQuery({
    queryKey: key,
    queryFn: () => httpClient.get<Document[]>(`/group-operations/${groupId}/documents`),
    refetchInterval: 15000,
  });
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState('PARTNER');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [inputKey, setInputKey] = useState(0);
  async function upload() {
    if (!file) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (file.size > 5242880) throw new Error('Mỗi tệp tối đa 5 MB');
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Không đọc được tệp'));
        reader.readAsDataURL(file);
      });
      await httpClient.post(`/group-operations/${groupId}/documents`, {
        name: file.name,
        kind,
        contentBase64,
      });
      setFile(null);
      setInputKey((key) => key + 1);
      setNotice('Đã lưu tài liệu.');
      await cache.invalidateQueries({ queryKey: ['group-operations'] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được tệp');
    } finally {
      setBusy(false);
    }
  }
  async function download(id: number) {
    setError('');
    setBusy(true);
    try {
      const doc = await httpClient.get<Document & { contentBase64: string }>(
        `/group-operations/${groupId}/documents/${id}`,
      );
      const bytes = Uint8Array.from(atob(doc.contentBase64), (c) => c.charCodeAt(0));
      downloadBlob(new Blob([bytes], { type: doc.mimeType }), doc.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được tệp');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={s.card} aria-label="Tài liệu của đoàn">
      <div className={s.toolbar}>
        <h2>Tài liệu & bàn giao</h2>
        <span className={s.muted}>{docs.data?.length ?? 0} tệp</span>
      </div>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          void upload();
        }}
      >
        <label>
          Tệp đính kèm
          <input
            key={inputKey}
            type="file"
            disabled={busy}
            accept=".pdf,.png,.jpg,.jpeg,.xlsx,.docx,.csv,.txt"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setNotice('');
            }}
          />
        </label>
        <label>
          Loại tài liệu
          <select disabled={busy} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="PARTNER">Hồ sơ partner gửi</option>
            <option value="SUPPLEMENT">Hồ sơ bổ sung</option>
            {!seller && <option value="RESULT">Kết quả visa</option>}
          </select>
        </label>
        <div className={s.actions}>
          <Button disabled={busy || !file}>Lưu tài liệu</Button>
          <span className={s.muted}>PDF, ảnh, Excel, Word, CSV, TXT · tối đa 5 MB/tệp</span>
        </div>
      </form>
      {(error || docs.error) && (
        <p role="alert" className={s.error}>
          {error || docs.error?.message}
        </p>
      )}
      {notice && (
        <p role="status" className={s.muted}>
          {notice}
        </p>
      )}
      {!!docs.data?.length && (
        <ul className={s.documents}>
          {docs.data.map((d) => (
            <li key={d.id}>
              <div>
                <strong>{d.name}</strong>
                <p className={s.muted}>
                  {d.kind === 'RESULT' ? 'Kết quả' : d.kind === 'SUPPLEMENT' ? 'Bổ sung' : 'Partner gửi'} ·{' '}
                  {Math.ceil(d.size / 1024)} KB · {new Date(d.createdAt).toLocaleDateString('vi-VN')}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void download(d.id)}
              >
                Tải xuống
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
