import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import { toAddendum, toAddendumBody, type ApiAddendum } from './addendum.mapper';
import type { ContractAddendum, ContractAddendumInput } from './contract.types';

/** Phụ lục HĐ (`/prices/contracts/:id/addenda`, BE-PRC-29): các đợt offer của HĐ nguyên tắc. */

export async function listAddenda(contractId: Id): Promise<ContractAddendum[]> {
  const rows = await httpClient.get<ApiAddendum[]>(`/prices/contracts/${contractId}/addenda`);
  return rows.map(toAddendum);
}

export async function saveAddendum(
  contractId: Id,
  input: ContractAddendumInput,
  id?: Id,
): Promise<ContractAddendum> {
  const body = toAddendumBody(input);
  const saved = id
    ? await httpClient.patch<ApiAddendum>(`/prices/addenda/${id}`, body)
    : await httpClient.post<ApiAddendum>(`/prices/contracts/${contractId}/addenda`, body);
  return toAddendum(saved);
}

export async function deleteAddendum(id: Id): Promise<void> {
  await httpClient.delete(`/prices/addenda/${id}`);
}
