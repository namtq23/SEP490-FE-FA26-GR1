import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';

export function TourRequestError({ error, retry }: { error?: Error | null; retry?: () => void }) {
  if (!error) return null;
  return (
    <Banner
      variant="danger"
      title="Chưa thực hiện được"
      detail={error.message}
      action={
        retry && (
          <Button variant="outline" size="sm" onClick={retry}>
            Thử lại
          </Button>
        )
      }
    />
  );
}
