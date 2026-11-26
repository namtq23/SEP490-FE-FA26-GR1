/** Đường dẫn trang đoàn của Seller (đoàn tự tạo khi khách xác nhận báo giá). */
export const groupHref = (groupId: string | number, tab?: 'feedback') =>
  `/customer-groups?group=${groupId}${tab ? `&tab=${tab}` : ''}`;
