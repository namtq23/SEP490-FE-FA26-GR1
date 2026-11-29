import { useState } from 'react';

const KEY = 'bbk-travel:tour-request-panel';

function readOpen() {
  try {
    return window.localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

export interface RequestPanelState {
  requestId: number | null;
  open: boolean;
  setOpen: (open: boolean) => void;
}

/** Ngăn "Yêu cầu khách" của chương trình lập từ yêu cầu; mặc định mở, nhớ lựa chọn trên trình duyệt này. */
export function useRequestPanel(requestId: number | null | undefined): RequestPanelState {
  const [open, setOpenState] = useState(readOpen);
  const setOpen = (value: boolean) => {
    setOpenState(value);
    try {
      window.localStorage.setItem(KEY, value ? '1' : '0');
    } catch {
      // Bộ nhớ trình duyệt bị chặn: vẫn bật/tắt được trong phiên này.
    }
  };
  return { requestId: requestId ?? null, open: !!requestId && open, setOpen };
}
