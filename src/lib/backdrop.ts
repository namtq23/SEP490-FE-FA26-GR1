import { useSyncExternalStore } from 'react';
import cityNight from '@/assets/backdrop/city-night.jpg';
import emberBlur from '@/assets/backdrop/ember-blur.jpg';
import jadeBlur from '@/assets/backdrop/jade-blur.jpg';
import mountainLake from '@/assets/backdrop/mountain-lake.jpg';
import navyBlur from '@/assets/backdrop/navy-blur.jpg';

/** Hình nền khung app (sau sidebar và tấm nội dung). `dots` = mặc định: nền chấm, không ảnh. */
export interface BackdropOption {
  id: string;
  label: string;
  /** URL ảnh; không có = nền chấm. */
  src?: string;
}

export const DEFAULT_BACKDROP = 'dots';

export const BACKDROPS: readonly BackdropOption[] = [
  { id: DEFAULT_BACKDROP, label: 'Nền chấm (mặc định)' },
  { id: 'navy-blur', label: 'Xanh navy', src: navyBlur },
  { id: 'ember-blur', label: 'Cam – xanh', src: emberBlur },
  { id: 'jade-blur', label: 'Xanh ngọc', src: jadeBlur },
  { id: 'mountain-lake', label: 'Hồ trên núi', src: mountainLake },
  { id: 'city-night', label: 'Thành phố đêm', src: cityNight },
];

export const BACKDROP_STORAGE_KEY = 'bbk-travel:backdrop';
const CHANGE_EVENT = 'bbk-travel:backdrop-change';

function findBackdrop(id: string | null): BackdropOption {
  return BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0];
}

function readBackdropId(): string {
  try {
    return findBackdrop(window.localStorage.getItem(BACKDROP_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_BACKDROP;
  }
}

/** Lưu lựa chọn (trình duyệt này); id lạ hoặc mặc định thì xoá khoá. Báo cho tab hiện tại, tab khác nhận qua `storage`. */
export function setBackdrop(id: string) {
  try {
    if (findBackdrop(id).id === DEFAULT_BACKDROP) window.localStorage.removeItem(BACKDROP_STORAGE_KEY);
    else window.localStorage.setItem(BACKDROP_STORAGE_KEY, id);
  } catch {
    /* bộ nhớ bị chặn: không lưu được, giữ nền hiện tại */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === BACKDROP_STORAGE_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Hình nền đang chọn; đồng bộ giữa các tab. */
export function useBackdrop(): BackdropOption {
  const id = useSyncExternalStore(subscribe, readBackdropId, () => DEFAULT_BACKDROP);
  return findBackdrop(id);
}
