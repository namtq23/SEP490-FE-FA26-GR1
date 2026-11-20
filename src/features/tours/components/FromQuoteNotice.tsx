import { Link, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';

/**
 * Mở tour mẫu từ một báo giá (`?fromQuote=<id>`): nhắc rằng đây là tour MẪU — sửa ở đây chỉ áp dụng cho báo giá
 * tạo sau, báo giá đang làm (có lịch trình riêng, sao chép lúc tạo) không đổi. Kèm lối quay lại báo giá.
 */
export function FromQuoteNotice() {
  const [params] = useSearchParams();
  const quoteId = params.get('fromQuote');
  if (!quoteId || !/^\d+$/.test(quoteId)) return null;
  return (
    <Banner
      variant="warning"
      title="Đây là tour mẫu, không phải lịch trình của báo giá"
      detail="Sửa tour mẫu chỉ áp dụng cho báo giá tạo sau. Muốn đổi lịch trình của đoàn đang báo giá, hãy sửa ngay trong màn báo giá (nút Sửa ngày, Thêm dịch vụ)."
      action={
        <Button size="sm" variant="outline" asChild>
          <Link to={`/quotes/${quoteId}`}>Quay lại báo giá</Link>
        </Button>
      }
    />
  );
}
