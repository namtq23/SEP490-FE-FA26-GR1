import { useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { isNotFound } from '@/lib/query';
import type { Id } from '@/types/common';
import { NotFoundPage } from '@/app/pages/NotFoundPage';
import { NewSheetWizard } from '../components/NewSheetWizard';
import { MatrixSkeleton } from '../components/PriceMatrix';
import { SheetWorkbench } from '../components/SheetWorkbench';
import { usePriceSheet } from '../hooks/use-price-sheets';
import { AttractionPriceEditor } from '../components/AttractionPrices/AttractionPriceEditor';
import { VisaPriceEditor } from '../components/VisaPrices/VisaPriceEditor';

/** Trình nhập bảng giá (S11/S12): `/price-sheets/new` → chọn NCC › HĐ › Mùa; `/price-sheets/:id` → ma trận + PDF. */
export function PriceSheetEditorPage() {
  const { sheetId, attractionSupplierId, visaSupplierId } = useParams();
  if (attractionSupplierId)
    return <AttractionPriceEditor key={attractionSupplierId} supplierId={attractionSupplierId} />;
  if (visaSupplierId) return <VisaPriceEditor key={visaSupplierId} supplierId={visaSupplierId} />;
  return sheetId ? <ExistingSheet sheetId={sheetId} /> : <NewSheet />;
}

function NewSheet() {
  useBreadcrumbLabel('Tạo bảng giá');
  return <NewSheetWizard />;
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Đang tải bảng giá">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-7 w-80" />
      <Skeleton className="h-10 w-full" />
      <MatrixSkeleton />
    </div>
  );
}

function ExistingSheet({ sheetId }: { sheetId: Id }) {
  const { data, error, isLoading, refetch } = usePriceSheet(sheetId);
  useBreadcrumbLabel(data ? `${data.supplier.name} — ${data.season.name}` : null);

  if (isNotFound(error))
    return (
      <NotFoundPage
        message="Không tìm thấy bảng giá — có thể đường dẫn sai hoặc đã bị xoá."
        listTo="/price-sheets"
      />
    );
  if (error)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được bảng giá"
        detail="Kiểm tra kết nối rồi thử lại."
        action={
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (isLoading || !data) return <EditorSkeleton />;
  if (data.sheet.serviceType === 'attraction')
    return <AttractionPriceEditor key={data.supplier.id} supplierId={data.supplier.id} />;
  return <SheetWorkbench key={data.sheet.id} detail={data} />;
}
