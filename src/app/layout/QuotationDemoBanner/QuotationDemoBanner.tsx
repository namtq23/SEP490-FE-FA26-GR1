import { Button } from '@/components/ui/button';
import { exitQuotationDemo } from '@/lib/quotation-demo';
import styles from './QuotationDemoBanner.module.css';

/** MOCK_QUOTATION_DEMO: banner riêng của preview; có thể xoá cả thư mục này khi gỡ mock báo giá. */
export function QuotationDemoBanner() {
  return (
    <aside className={styles.root} aria-label="Chế độ dữ liệu mẫu">
      <p>
        <strong>Dữ liệu mẫu</strong> · Bạn có thể thử sửa và lưu báo giá. Thay đổi chỉ lưu trong trình duyệt.
      </p>
      <Button variant="outline" size="sm" onClick={exitQuotationDemo}>
        Quay lại dữ liệu thật
      </Button>
    </aside>
  );
}
