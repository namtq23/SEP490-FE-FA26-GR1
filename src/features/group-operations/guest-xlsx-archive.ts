// Bounded extraction for image-heavy guest workbooks; no network or filesystem targets.
export async function readGuestArchive(buffer: ArrayBuffer) {
  const view = new DataView(buffer),
    bytes = new Uint8Array(buffer),
    decoder = new TextDecoder();
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error('Tệp không phải XLSX hợp lệ');
  const count = view.getUint16(end + 10, true);
  if (count > 2000) throw new Error('Tệp Excel có quá nhiều thành phần');
  let pointer = view.getUint32(end + 16, true),
    total = 0;
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    if (pointer + 46 > bytes.length || view.getUint32(pointer, true) !== 0x02014b50)
      throw new Error('Tệp Excel bị hỏng');
    const method = view.getUint16(pointer + 10, true),
      compressed = view.getUint32(pointer + 20, true),
      declared = view.getUint32(pointer + 24, true);
    const nameLen = view.getUint16(pointer + 28, true),
      extra = view.getUint16(pointer + 30, true),
      comment = view.getUint16(pointer + 32, true),
      offset = view.getUint32(pointer + 42, true);
    const name = decoder.decode(bytes.subarray(pointer + 46, pointer + 46 + nameLen));
    if (name.startsWith('/') || name.split('/').includes('..') || name.includes('\\') || files.has(name))
      throw new Error('Đường dẫn trong XLSX không hợp lệ');
    if (declared > 30 * 1024 * 1024 || total + declared > 50 * 1024 * 1024)
      throw new Error('Tệp Excel quá lớn sau giải nén (tối đa 50 MB)');
    if (offset + 30 > bytes.length) throw new Error('Tệp Excel bị hỏng');
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    if (start + compressed > bytes.length) throw new Error('Tệp Excel bị cắt ngắn');
    const raw = bytes.slice(start, start + compressed);
    let data: Uint8Array;
    if (method === 0) data = raw;
    else if (method === 8) {
      const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const next = await reader.read();
          if (next.done) break;
          size += next.value.length;
          if (size > declared || total + size > 50 * 1024 * 1024)
            throw new Error('Kích thước giải nén của XLSX không hợp lệ');
          chunks.push(next.value);
        }
      } catch (e) {
        await reader.cancel();
        throw e;
      }
      data = new Uint8Array(size);
      let pos = 0;
      for (const chunk of chunks) {
        data.set(chunk, pos);
        pos += chunk.length;
      }
    } else throw new Error('XLSX sử dụng kiểu nén chưa hỗ trợ');
    if (data.length !== declared) throw new Error('Kích thước thành phần XLSX không hợp lệ');
    total += data.length;
    files.set(name, data);
    pointer += 46 + nameLen + extra + comment;
  }
  return files;
}
