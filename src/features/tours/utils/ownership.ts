/** Tour mẫu dùng chung cho mọi seller, nhưng chỉ người tạo được sửa (BE trả 403 với người khác). */
export function isTourOwner(tour: { createdBy: number }, userId: string | undefined): boolean {
  return userId !== undefined && String(tour.createdBy) === userId;
}
