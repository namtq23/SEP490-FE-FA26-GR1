export interface PreparedPhoto {
  name: string;
  contentBase64: string;
  dataUrl: string;
  size: number;
}
export async function prepareGuestPhoto(blob: Blob, name = 'ho-chieu.jpg'): Promise<PreparedPhoto> {
  if (!blob.size || blob.size > 10 * 1024 * 1024)
    throw new Error('Chọn ảnh JPG/PNG tối đa 10 MB; ảnh lưu cần dưới 2 MB');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png =
    bytes.length >= 24 && bytes.slice(0, 8).every((b, i) => b === [137, 80, 78, 71, 13, 10, 26, 10][i]);
  if (!jpeg && !png) throw new Error('Chỉ hỗ trợ ảnh JPG/JPEG hoặc PNG');
  if (png) {
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (header.getUint32(16) * header.getUint32(20) > 24000000)
      throw new Error('Ảnh quá lớn; chọn ảnh tối đa 24 megapixel');
  }
  const bitmap = await createImageBitmap(new Blob([bytes], { type: jpeg ? 'image/jpeg' : 'image/png' }));
  let result: Blob;
  try {
    if (bitmap.width * bitmap.height > 24000000) throw new Error('Ảnh quá lớn; chọn ảnh tối đa 24 megapixel');
    if (jpeg) result = new Blob([bytes], { type: 'image/jpeg' });
    else {
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Không xử lý được ảnh trên trình duyệt');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0);
      result = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Không chuyển được ảnh PNG'))),
          'image/jpeg',
          0.94,
        ),
      );
    }
  } finally {
    bitmap.close();
  }
  if (result.size >= 2097152) throw new Error('Ảnh sau xử lý cần nhỏ hơn 2 MB; chọn ảnh dung lượng nhỏ hơn');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không đọc được ảnh'));
    reader.readAsDataURL(result);
  });
  return {
    name: name.replace(/\.[^.]+$/, '').slice(0, 150) + '.jpg',
    contentBase64: dataUrl.split(',')[1],
    dataUrl,
    size: result.size,
  };
}
