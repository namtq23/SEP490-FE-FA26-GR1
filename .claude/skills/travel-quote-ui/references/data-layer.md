# Lớp dữ liệu: mock hôm nay, API mai sau (không sửa UI)

Ý tưởng: UI → **hook** → **service (interface có kiểu)** → chọn **mock** hoặc **api**.
Khi có backend, chỉ điền `*.api.ts` và tắt cờ `USE_MOCK`. UI giữ nguyên.

## 1. Cấu hình chung — `src/services/config.ts`

```ts
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
export const MOCK_DELAY_MS = 350; // giả lập độ trễ mạng cho giống thật
```

`.env` (mock): `VITE_USE_MOCK=true`
`.env.production` (thật): `VITE_USE_MOCK=false` + `VITE_API_BASE_URL=https://...`

## 2. Kiểu dùng chung — `src/types/common.ts`

```ts
export type Id = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}
```

## 3. httpClient (chỉ dùng khi gắn API) — `src/services/httpClient.ts`

```ts
import { API_BASE_URL } from './config';

export async function httpClient<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}
```

## 4. Ví dụ đầy đủ một feature — `accommodation` (khách sạn)

### 4a. `hotel.types.ts` — hợp đồng dữ liệu + interface service

```ts
import type { Id, Paginated, ListQuery } from '@/types/common';

export type StarRating = 3 | 4 | 5;
export type FiveStarClass = 'international' | 'local' | 'near-threshold';

export interface Hotel {
  id: Id;
  name: string;
  partnerId: Id;
  star: StarRating;
  fiveStarClass?: FiveStarClass; // chỉ khi star === 5
  area: string;
  roomTypes: RoomType[];
}

export interface RoomType {
  id: Id;
  name: string;
  capacity: number;
}

export interface CreateHotelInput {
  name: string;
  partnerId: Id;
  star: StarRating;
  fiveStarClass?: FiveStarClass;
  area: string;
}

// ★ Đây là "hợp đồng" mà cả mock và api thật phải tuân theo
export interface HotelService {
  list(query?: ListQuery): Promise<Paginated<Hotel>>;
  getById(id: Id): Promise<Hotel>;
  create(input: CreateHotelInput): Promise<Hotel>;
  update(id: Id, input: Partial<CreateHotelInput>): Promise<Hotel>;
  remove(id: Id): Promise<void>;
}
```

### 4b. `mocks/hotels.fixture.ts` — dữ liệu giả tách riêng

```ts
import type { Hotel } from '../services/hotel.types';

export const hotelFixtures: Hotel[] = [
  {
    id: 'h1', name: 'Sunrise Beach Resort', partnerId: 'p1',
    star: 5, fiveStarClass: 'international', area: 'Đà Nẵng',
    roomTypes: [
      { id: 'r1', name: 'Deluxe', capacity: 2 },
      { id: 'r2', name: 'Suite', capacity: 3 },
    ],
  },
  {
    id: 'h2', name: 'City Center Hotel', partnerId: 'p2',
    star: 4, area: 'Hà Nội',
    roomTypes: [{ id: 'r3', name: 'Standard', capacity: 2 }],
  },
];
```

### 4c. `hotel.mock.ts` — cài đặt giả (in-memory)

```ts
import type { Id, Paginated, ListQuery } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type { Hotel, CreateHotelInput, HotelService } from './hotel.types';
import { hotelFixtures } from '../mocks/hotels.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));
let db = [...hotelFixtures]; // bản sao để mutate an toàn trong phiên

export const hotelService: HotelService = {
  async list(query: ListQuery = {}) {
    await delay();
    const { page = 1, pageSize = 10, search = '' } = query;
    const filtered = db.filter((h) => h.name.toLowerCase().includes(search.toLowerCase()));
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length, page, pageSize,
    } satisfies Paginated<Hotel>;
  },
  async getById(id: Id) {
    await delay();
    const found = db.find((h) => h.id === id);
    if (!found) throw new Error('Không tìm thấy khách sạn');
    return found;
  },
  async create(input: CreateHotelInput) {
    await delay();
    const hotel: Hotel = { id: `h${Date.now()}`, roomTypes: [], ...input };
    db = [hotel, ...db];
    return hotel;
  },
  async update(id, input) {
    await delay();
    db = db.map((h) => (h.id === id ? { ...h, ...input } : h));
    return this.getById(id);
  },
  async remove(id) {
    await delay();
    db = db.filter((h) => h.id !== id);
  },
};
```

### 4d. `hotel.api.ts` — bản THẬT (để trống có kiểm soát cho tới khi có API)

```ts
import type { Id, ListQuery } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type { Hotel, CreateHotelInput, HotelService } from './hotel.types';

// Khi backend xong, chỉ cần điền các dòng dưới — UI KHÔNG đổi.
export const hotelService: HotelService = {
  list: (q: ListQuery = {}) =>
    httpClient(`/hotels?page=${q.page ?? 1}&pageSize=${q.pageSize ?? 10}&search=${q.search ?? ''}`),
  getById: (id: Id) => httpClient(`/hotels/${id}`),
  create: (input: CreateHotelInput) =>
    httpClient('/hotels', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) =>
    httpClient(`/hotels/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  remove: (id) => httpClient(`/hotels/${id}`, { method: 'DELETE' }).then(() => undefined),
};
```

### 4e. `hotel.service.ts` — ★ CÔNG TẮC mock/api

```ts
import { USE_MOCK } from '@/services/config';
import { hotelService as mock } from './hotel.mock';
import { hotelService as real } from './hotel.api';
import type { HotelService } from './hotel.types';

export const hotelService: HotelService = USE_MOCK ? mock : real;
```

## 5. Hook — cầu nối duy nhất giữa UI và service

`src/features/accommodation/hooks/useHotels.ts`:
```ts
import { useEffect, useState, useCallback } from 'react';
import type { Paginated, ListQuery } from '@/types/common';
import type { Hotel } from '../services/hotel.types';
import { hotelService } from '../services/hotel.service';

export function useHotels(query: ListQuery = {}) {
  const [data, setData] = useState<Paginated<Hotel>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const reload = useCallback(() => {
    setLoading(true);
    hotelService.list(query)
      .then(setData)
      .catch((e) => setError(String(e.message ?? e)))
      .finally(() => setLoading(false));
  }, [query.page, query.pageSize, query.search]); // eslint-disable-line

  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload };
}
```

> UI chỉ dùng `const { data, loading, error } = useHotels({ search })`.
> **Không** component nào biết dữ liệu đến từ mock hay API.

## 6. Recipe — Thêm một feature module (7 bước)

1. `services/<x>.types.ts`: khai báo entity, input, và `interface <X>Service`.
2. `mocks/<x>.fixture.ts`: dữ liệu giả.
3. `services/<x>.mock.ts`: cài `<X>Service` bằng in-memory + `delay()`.
4. `services/<x>.api.ts`: cài `<X>Service` bằng `httpClient` (điền dần).
5. `services/<x>.service.ts`: `export const xService = USE_MOCK ? mock : real`.
6. `hooks/use<X>.ts`: gọi service, trả `{ data, loading, error, reload }`.
7. `pages/` + `components/` + route trong `app/router.tsx` + menu.

## 7. Nâng cấp tuỳ chọn (không bắt buộc cho đồ án)

- **TanStack Query**: thay hook thủ công bằng `useQuery`/`useMutation` — cache, retry, invalidate tốt hơn. Vẫn gọi qua `*.service.ts`, seam không đổi.
- **MSW (Mock Service Worker)**: mock ở tầng mạng, UI gọi `httpClient` thật từ đầu; khi có API chỉ tắt MSW. Chọn nếu nhóm muốn "giống thật" tối đa.
