# Template — Scaffold một feature (copy & thay `Entity`/`entity`)

Thay `Entity` (PascalCase) và `entity` (camelCase) bằng tên thực (vd `Season`/`season`).
Đặt vào `src/features/<module>/`.

## `services/entity.types.ts`
```ts
import type { Id, Paginated, ListQuery } from '@/types/common';

export interface Entity {
  id: Id;
  name: string;
  // ...thêm field
}
export interface CreateEntityInput {
  name: string;
  // ...
}
export interface EntityService {
  list(query?: ListQuery): Promise<Paginated<Entity>>;
  getById(id: Id): Promise<Entity>;
  create(input: CreateEntityInput): Promise<Entity>;
  update(id: Id, input: Partial<CreateEntityInput>): Promise<Entity>;
  remove(id: Id): Promise<void>;
}
```

## `mocks/entities.fixture.ts`
```ts
import type { Entity } from '../services/entity.types';
export const entityFixtures: Entity[] = [
  { id: 'e1', name: 'Mẫu 1' },
  { id: 'e2', name: 'Mẫu 2' },
];
```

## `services/entity.mock.ts`
```ts
import type { Id, Paginated, ListQuery } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type { Entity, CreateEntityInput, EntityService } from './entity.types';
import { entityFixtures } from '../mocks/entities.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));
let db = [...entityFixtures];

export const entityService: EntityService = {
  async list(q: ListQuery = {}) {
    await delay();
    const { page = 1, pageSize = 10, search = '' } = q;
    const f = db.filter((x) => x.name.toLowerCase().includes(search.toLowerCase()));
    const s = (page - 1) * pageSize;
    return { items: f.slice(s, s + pageSize), total: f.length, page, pageSize } satisfies Paginated<Entity>;
  },
  async getById(id: Id) {
    await delay();
    const f = db.find((x) => x.id === id);
    if (!f) throw new Error('Không tìm thấy');
    return f;
  },
  async create(input: CreateEntityInput) {
    await delay();
    const e: Entity = { id: `e${Date.now()}`, ...input };
    db = [e, ...db];
    return e;
  },
  async update(id, input) { await delay(); db = db.map((x) => (x.id === id ? { ...x, ...input } : x)); return this.getById(id); },
  async remove(id) { await delay(); db = db.filter((x) => x.id !== id); },
};
```

## `services/entity.api.ts`
```ts
import type { Id, ListQuery } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type { Entity, CreateEntityInput, EntityService } from './entity.types';

export const entityService: EntityService = {
  list: (q: ListQuery = {}) => httpClient(`/entities?page=${q.page ?? 1}&pageSize=${q.pageSize ?? 10}&search=${q.search ?? ''}`),
  getById: (id: Id) => httpClient(`/entities/${id}`),
  create: (input) => httpClient('/entities', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) => httpClient(`/entities/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  remove: (id) => httpClient(`/entities/${id}`, { method: 'DELETE' }).then(() => undefined),
};
```

## `services/entity.service.ts`
```ts
import { USE_MOCK } from '@/services/config';
import { entityService as mock } from './entity.mock';
import { entityService as real } from './entity.api';
import type { EntityService } from './entity.types';
export const entityService: EntityService = USE_MOCK ? mock : real;
```

## `hooks/useEntities.ts`
```ts
import { useEffect, useState, useCallback } from 'react';
import type { Paginated, ListQuery } from '@/types/common';
import type { Entity } from '../services/entity.types';
import { entityService } from '../services/entity.service';

export function useEntities(query: ListQuery = {}) {
  const [data, setData] = useState<Paginated<Entity>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    setLoading(true);
    entityService.list(query).then(setData).catch((e) => setError(String(e.message ?? e))).finally(() => setLoading(false));
  }, [query.page, query.pageSize, query.search]); // eslint-disable-line
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload };
}
```
