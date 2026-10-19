import type { Currency, Id } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import type { GridPos } from '../utils/grid-nav';
import type { DiffRow } from '../utils/sheet-diff';

export interface EditingState {
  pos: GridPos;
  text: string;
  /** Sửa bằng Enter → chọn hết chữ; gõ số → con trỏ cuối. */
  selectAll: boolean;
  error?: string;
}

export type CommitMove = 'down' | 'right' | 'left' | 'none';

export interface MatrixControllerOptions {
  items: ServiceItem[];
  segments: MarketSegment[];
  currency: Currency;
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  editable: boolean;
  onEdit?: (patches: PriceCellPatch[]) => void;
  /** Shift+Enter → CellDetailSheet. */
  onDetail?: (pos: GridPos) => void;
  /** Dán ≥2 ô → DiffDialog. */
  onPasteBlock?: (rows: DiffRow[]) => void;
  onSave?: () => void;
  /** Panel trả về đang mở: Space / bấm ô để gắn. */
  onToggleFlag?: (positions: GridPos[]) => void;
}
