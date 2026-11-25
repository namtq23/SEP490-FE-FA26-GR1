import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/xlsx';
import { Download, FileImage, FileText, Upload } from 'lucide-react';
import s from './operations-styles';
const KIND_LABEL: Record<string, string> = {
  PARTNER: 'Partner gửi',
  SUPPLEMENT: 'Bổ sung',
  RESULT: 'Kết quả',
};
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
  const [filter, setFilter] = useState('ALL');
  const all = docs.data ?? [];
  const filters = [
    { value: 'ALL', label: 'Tất cả', count: all.length },
    ...Object.entries(KIND_LABEL)
      .map(([value, label]) => ({
        value,
        label,
        count: all.filter((d) => d.kind === value).length,
      }))
      .filter((f) => f.count > 0),
  ];
  const activeFilter = filters.some((f) => f.value === filter) ? filter : 'ALL';
  const shown = activeFilter === 'ALL' ? all : all.filter((d) => d.kind === activeFilter);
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
        className={s.docUpload}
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
        <Button disabled={busy || !file}>
          <Upload />
          Lưu tài liệu
        </Button>
        <span className={`${s.muted} ${s.docHint}`}>
          PDF, ảnh, Excel, Word, CSV, TXT · tối đa 5 MB/tệp
        </span>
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
      {!!all.length && (
        <>
          <div className={s.docFilters} role="group" aria-label="Lọc theo loại tài liệu">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label} <span>{f.count}</span>
              </button>
            ))}
          </div>
          <ul className={s.documents}>
            {shown.map((d) => {
              const Icon = d.mimeType?.startsWith('image/') ? FileImage : FileText;
              return (
                <li key={d.id}>
                  <Icon aria-hidden className={s.docIcon} />
                  <span className={s.docName} title={d.name}>
                    {d.name}
                  </span>
                  <span className={s.docKind} data-kind={d.kind}>
                    {KIND_LABEL[d.kind] ?? d.kind}
                  </span>
                  <span className={s.docMeta}>
                    {Math.ceil(d.size / 1024)} KB · {new Date(d.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    aria-label={`Tải xuống ${d.name}`}
                    title="Tải xuống"
                    onClick={() => void download(d.id)}
                  >
                    <Download />
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
