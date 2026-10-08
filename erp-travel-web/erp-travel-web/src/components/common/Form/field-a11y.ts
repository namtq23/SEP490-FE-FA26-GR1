/** Thuộc tính a11y của ô nhập: id + aria-invalid + aria-describedby tới lỗi/gợi ý (đi cùng `FormField`). */
export function fieldA11y(id: string, error?: string, hasHint?: unknown) {
  return {
    id,
    'aria-invalid': !!error,
    'aria-describedby': error ? `${id}-error` : hasHint ? `${id}-hint` : undefined,
  };
}

/** Lấy thông điệp lỗi của trường (react-hook-form) theo đường dẫn "a.b". */
export function errorAt(errors: object, path: string): string | undefined {
  let node: unknown = errors;
  for (const key of path.split('.')) {
    if (!node || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  const message = node && typeof node === 'object' ? (node as { message?: unknown }).message : undefined;
  return typeof message === 'string' ? message : undefined;
}
