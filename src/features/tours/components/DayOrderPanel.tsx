import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowLeftRight, GripVertical, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTourMutation } from '../hooks/use-tours';
import { dropIndex, moveItem, swapItems } from '../utils/reorder';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { TourDetail } from '../services/tours.types';
import s from './DayOrderPanel.module.css';

type Day = TourDetail['days'][number];

/**
 * Mục lục ngày của chủ tour: kéo tay nắm ⠿ (hoặc Tab + ↑/↓) để đổi vị trí ngày, rồi bấm "Lưu thứ tự".
 * Nội dung mỗi ngày (tiêu đề, mô tả, dịch vụ) đi theo ngày — chỉ đổi vị trí. Nút "+" giữa hai ngày
 * chèn một ngày trống vào đó, các ngày sau lùi xuống.
 */
export function DayOrderPanel({ tour }: { tour: TourDetail }) {
  const mutation = useTourMutation(String(tour.id));
  const [list, setList] = useState<Day[]>(tour.days);
  const [synced, setSynced] = useState(tour.days);
  // Tour tải lại (sau khi lưu / chèn) → đồng bộ danh sách, bỏ thứ tự đang kéo dở.
  if (synced !== tour.days) {
    setSynced(tour.days);
    setList(tour.days);
  }
  const changed = list.some((d, i) => d.dayNumber !== i + 1);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const busy = mutation.isPending;

  // Kéo mượt: KHÔNG sắp lại danh sách khi đang kéo (tránh dòng nhảy → điểm thả tính lại → giật).
  // Chụp vị trí các dòng lúc bắt đầu, dòng đang kéo đi theo con trỏ bằng transform, các dòng khác
  // trượt nhường chỗ (có transition); thả tay mới đổi thứ tự thật.
  const start = useRef<{ y: number; mids: number[]; height: number } | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number; dy: number } | null>(null);
  function startDrag(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (busy || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rects = list.map((_, i) => rows.current[i]?.getBoundingClientRect());
    start.current = {
      y: e.clientY,
      mids: rects.map((r) => (r ? r.top + r.height / 2 : 0)),
      height: rects[index]?.height ?? 0,
    };
    setDrag({ from: index, to: index, dy: 0 });
  }
  function moveDrag(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || !start.current) return;
    const dy = e.clientY - start.current.y;
    const to = dropIndex(start.current.mids, start.current.mids[drag.from]! + dy, drag.from);
    setDrag({ from: drag.from, to, dy });
  }
  function endDrag() {
    if (drag && drag.to !== drag.from) setList(moveItem(list, drag.from, drag.to));
    start.current = null;
    setDrag(null);
  }
  // Vị trí hiển thị khi đang kéo: dòng kéo theo con trỏ, các dòng giữa nhường chỗ (set thẳng DOM,
  // dự án cấm inline style).
  useLayoutEffect(() => {
    const h = start.current?.height ?? 0;
    rows.current.forEach((el, i) => {
      if (!el) return;
      let y = 0;
      if (drag) {
        const { from, to, dy } = drag;
        if (i === from) y = dy;
        else if (from < to && i > from && i <= to) y = -h;
        else if (to < from && i >= to && i < from) y = h;
      }
      el.style.transform = y ? `translateY(${y}px)` : '';
    });
  }, [drag]);
  function keyMove(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step || index + step < 0 || index + step >= list.length) return;
    e.preventDefault();
    setList(moveItem(list, index, index + step));
    requestAnimationFrame(() =>
      rows.current[index + step]?.querySelector<HTMLButtonElement>('[data-drag-handle]')?.focus(),
    );
  }
  function saveOrder() {
    mutation.mutate(
      { kind: 'order', order: list.map((d) => d.dayNumber) },
      {
        onSuccess: () => toast.success('Đã lưu thứ tự ngày.'),
        onError: (e) => toast.error(e.message),
      },
    );
  }
  function insertAt(at: number) {
    mutation.mutate(
      { kind: 'insert', at },
      {
        onSuccess: () => toast.success(`Đã chèn ngày trống vào vị trí ${at}.`),
        onError: (e) => toast.error(e.message),
      },
    );
  }
  const insertButton = (at: number) => (
    <button
      type="button"
      className={s.insert}
      disabled={busy || changed || tour.durationDays >= 60}
      onClick={() => insertAt(at)}
      title={changed ? 'Lưu hoặc huỷ thứ tự đang đổi trước khi chèn' : `Chèn ngày trống vào vị trí ${at}`}
      aria-label={`Chèn ngày trống vào vị trí ${at}`}
    >
      <Plus size={12} aria-hidden />
      <span>Chèn ngày</span>
    </button>
  );

  return (
    <nav aria-label="Thứ tự ngày" className={s.panel} data-dragging={!!drag || undefined}>
      <div className={s.head}>
        <h2>Thứ tự ngày</h2>
        <p className={s.hint}>
          Kéo <GripVertical size={12} aria-label="tay nắm" /> để di chuyển, bấm{' '}
          <ArrowLeftRight size={12} aria-label="nút đổi chỗ" /> để đổi chỗ hai ngày.
        </p>
      </div>
      <ol className={s.list}>
        {list.map((day, index) => {
          const moved = day.dayNumber !== index + 1;
          return (
            <li
              key={day.id}
              ref={(el) => {
                rows.current[index] = el;
              }}
              data-dragging={drag?.from === index || undefined}
            >
              {insertButton(index + 1)}
              <div className={s.row} data-moved={moved || undefined}>
                <button
                  type="button"
                  data-drag-handle
                  className={s.handle}
                  aria-label={`Kéo để đổi vị trí ngày ${index + 1}: ${day.title || 'chưa có tiêu đề'} (hoặc ↑/↓)`}
                  disabled={busy}
                  onPointerDown={(e) => startDrag(e, index)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(e) => keyMove(e, index)}
                >
                  <GripVertical size={14} aria-hidden />
                </button>
                <span className={s.dot} data-filled={day.items.length > 0 || undefined} aria-hidden />
                <a href={`#day-${day.dayNumber}`} className={s.link}>
                  <span className={s.no}>N{index + 1}</span>
                  <span className={s.title}>{day.title || 'Chưa có tiêu đề'}</span>
                </a>
                <span className={s.was}>{moved ? `từ N${day.dayNumber}` : ''}</span>
                <span className={s.count}>{day.items.length}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className={s.swap}
                      disabled={busy || list.length < 2}
                      aria-label={`Đổi chỗ ngày ${index + 1} với ngày khác`}
                      title="Đổi chỗ với ngày khác"
                    >
                      <ArrowLeftRight size={13} aria-hidden />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
                    <DropdownMenuLabel className="text-caption text-ink-3">
                      Đổi chỗ N{index + 1} · {day.title || 'Chưa có tiêu đề'} với…
                    </DropdownMenuLabel>
                    {list.map((other, j) =>
                      j === index ? null : (
                        <DropdownMenuItem
                          key={other.id}
                          onSelect={() => {
                            setList(swapItems(list, index, j));
                            toast.info(`Đã đổi chỗ N${index + 1} ↔ N${j + 1}. Bấm "Lưu thứ tự" để lưu.`);
                          }}
                        >
                          <span className="w-7 font-semibold text-ink-3">N{j + 1}</span>
                          <span className="truncate">{other.title || 'Chưa có tiêu đề'}</span>
                        </DropdownMenuItem>
                      ),
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
        <li>{insertButton(list.length + 1)}</li>
      </ol>
      {/* Một lối chèn ngày rõ ràng cho mọi thiết bị (vạch giữa các ngày chỉ hiện khi rê chuột). */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={s.insertMenu}
            disabled={busy || changed || tour.durationDays >= 60}
            title={changed ? 'Lưu hoặc huỷ thứ tự đang đổi trước khi chèn' : undefined}
          >
            <Plus aria-hidden /> Chèn ngày…
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
          <DropdownMenuLabel className="text-caption text-ink-3">Chèn một ngày trống</DropdownMenuLabel>
          {list.map((day, i) => (
            <DropdownMenuItem key={day.id} onSelect={() => insertAt(i + 1)}>
              Trước N{i + 1} · <span className="truncate">{day.title || 'Chưa có tiêu đề'}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onSelect={() => insertAt(list.length + 1)}>
            Vào cuối chương trình (N{list.length + 1})
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {changed && (
        <div className={s.actions}>
          <span>Thứ tự đã đổi — nội dung từng ngày giữ nguyên.</span>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setList(tour.days)}>
            Huỷ
          </Button>
          <Button size="sm" disabled={busy} onClick={saveOrder}>
            {busy ? 'Đang lưu…' : 'Lưu thứ tự'}
          </Button>
        </div>
      )}
    </nav>
  );
}
