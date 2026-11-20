import { useEffect, useState } from 'react';
import { availabilityFromStatus, shouldProbe, type FileAvailability } from './file-availability';

/**
 * Hỏi thử một nhịp xem file còn trên kho lưu trữ không, trước khi nhúng vào khung xem.
 * Lỗi mạng hoặc bị CORS chặn → trả `unknown` (vẫn nhúng như cũ), chỉ khi máy chủ trả
 * 404/410/401/403 mới kết luận file đã bị xoá hoặc không còn quyền đọc.
 */
export function useFileAvailability(url?: string): FileAvailability {
  const [state, setState] = useState<FileAvailability>(() =>
    url ? (shouldProbe(url) ? 'checking' : 'available') : 'unknown',
  );
  useEffect(() => {
    if (!url) return setState('unknown');
    if (!shouldProbe(url)) return setState('available');
    setState('checking');
    const abort = new AbortController();
    fetch(url, { method: 'HEAD', signal: abort.signal })
      .then((res) => setState(availabilityFromStatus(res.status)))
      .catch(() => {
        if (!abort.signal.aborted) setState('unknown');
      });
    return () => abort.abort();
  }, [url]);
  return state;
}
