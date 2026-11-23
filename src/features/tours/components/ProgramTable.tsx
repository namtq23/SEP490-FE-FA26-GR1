import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type {
  BackendQuotationDetail,
  BackendQuotationItem,
} from '@/features/quotes/services/quotation-detail.api';
import { dayPlace } from '@/features/quotes/utils/day-place';
import { mealText } from '../utils/meals';
import s from './ProgramTable.module.css';

/** Shared program view; never renders internal quotation-item notes or cost data. */
export function ProgramTable({
  detail,
  customer = false,
  editDay,
  editItem,
}: {
  detail: BackendQuotationDetail;
  customer?: boolean;
  editDay?: (day: NonNullable<BackendQuotationDetail['itinerary']>[number]) => void;
  editItem?: (item: BackendQuotationItem) => void;
}) {
  const selected = detail.options.find((o) => o.isSelected);
  const days = detail.itinerary ?? [];
  const rows = detail.items.filter(
    (i) =>
      !customer ||
      ((i.isApplied || detail.unpricedItemIds?.includes(i.id)) &&
        (!selected || selected.itemIds.includes(i.id))),
  );
  const content = (items: BackendQuotationItem[]) =>
    items.map((item) => (
      <div key={item.id} className={s.service}>
        <span>{item.name}</span>
        {item.meals?.length ? (
          <small>
            {item.serviceCategory === 'ACCOMMODATION'
              ? 'Ăn sáng gồm trong giá phòng'
              : `Bữa: ${mealText(item.meals)}`}
          </small>
        ) : null}
        {!customer && (
          <small>
            {item.quantity} {item.unit} × {item.occurrenceCount}
            {detail.unpricedItemIds?.includes(item.id) ? ' · Chờ giá' : ''}
          </small>
        )}
        {editItem && (
          <Button size="xs" variant="link" onClick={() => editItem(item)}>
            Sửa dịch vụ
          </Button>
        )}
      </div>
    ));
  return (
    <div className={`${s.scroll} ${customer ? s.customer : ''}`}>
      <table>
        <thead>
          <tr>
            <th>Ngày</th>
            <th>Khách sạn</th>
            <th>Nội dung lịch trình</th>
            <th>Bữa ăn / tiêu chuẩn</th>
            <th>Dịch vụ khác</th>
            {editDay && <th>Thao tác</th>}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const items = rows.filter((item) => item.dayNumber === day.dayNumber);
            return (
              <tr key={day.dayNumber}>
                <td>
                  D{day.dayNumber}
                  <br />
                  {formatDate(addDays(detail.startDate, day.dayNumber - 1))}
                  {dayPlace({ areaName: day.areaName ?? undefined, nights: day.nights }) && (
                    <>
                      <br />
                      <small>{dayPlace({ areaName: day.areaName ?? undefined, nights: day.nights })}</small>
                    </>
                  )}
                </td>
                <td>{content(items.filter((i) => i.serviceCategory === 'ACCOMMODATION'))}</td>
                <td>
                  <strong>{day.title}</strong>
                  <p className={s.description}>{day.description}</p>
                </td>
                <td>{content(items.filter((i) => i.serviceCategory === 'DINING'))}</td>
                <td>
                  {content(
                    items.filter(
                      (i) => i.serviceCategory !== 'DINING' && i.serviceCategory !== 'ACCOMMODATION',
                    ),
                  )}
                </td>
                {editDay && (
                  <td>
                    <Button size="sm" variant="outline" onClick={() => editDay(day)}>
                      Sửa ngày {day.dayNumber}
                    </Button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
