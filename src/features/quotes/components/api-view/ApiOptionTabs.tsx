import { useState } from 'react';
import { Check, Columns3, ListChecks, Plus } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { BackendQuotationDetail, BackendQuotationOption } from '../../services/quotation-detail.api';
import type { OptionTotals } from '../../utils/pricing.types';
import { cloneItemIds, nextOptionCode } from '../../utils/option-scope';
import type { OptionScopeMode } from './use-option-workspace';
import { optionTone } from './option-tone';
import { FormField, WorkspaceForm } from './WorkspaceForm';

interface Props {
  detail: BackendQuotationDetail;
  totals: OptionTotals[];
  activeCode: string | undefined;
  comparing: boolean;
  editable: boolean;
  pending: boolean;
  mode: OptionScopeMode;
  savedAt?: string;
  onMode: (mode: OptionScopeMode) => void;
  onOpen: (code: string) => void;
  onCompare: () => void;
  onSelect: (code: string) => void;
  onEditItems: (option: BackendQuotationOption) => void;
  onCreate: (input: { code: string; name: string; itemIds: number[] }) => Promise<void>;
}

/**
 * #176 — Tabs phương án phía trên lịch trình: mỗi tab là một báo giá đầy đủ, "+ Thêm phương án" nhân bản
 * phương án đang xem rồi sửa phần khác; tab "So sánh" đặt các phương án cạnh nhau. Thanh ngữ cảnh luôn nói
 * rõ đang sửa phương án nào và dịch vụ thêm mới vào đâu.
 */
export function ApiOptionTabs(props: Props) {
  const { detail, activeCode, comparing, editable, pending } = props;
  const [creating, setCreating] = useState(false);
  const code = nextOptionCode(detail);
  const active = detail.options.find((o) => o.code === activeCode);
  const multi = detail.options.length > 1;
  const tone = optionTone(activeCode);

  return (
    <section aria-label="Phương án báo giá" className="flex min-w-0 flex-col gap-0">
      <div
        role="tablist"
        aria-label="Phương án"
        className="flex flex-wrap items-end gap-1 border-b border-rule"
      >
        {detail.options.map((o) => {
          const selectedTab = !comparing && o.code === activeCode;
          const t = props.totals.find((x) => x.code === o.code);
          return (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={selectedTab}
              onClick={() => props.onOpen(o.code)}
              className={cn(
                '-mb-px flex min-w-0 items-center gap-2 rounded-t-md border border-b-0 px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring',
                selectedTab
                  ? cn('border-t-[3px] border-rule bg-sheet', optionTone(o.code).top)
                  : 'border-transparent text-ink-2 hover:bg-sheet-2',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'inline-grid size-6 shrink-0 place-items-center rounded text-caption font-bold',
                  optionTone(o.code).badge,
                )}
              >
                {o.code}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="max-w-[16ch] truncate text-body font-semibold text-ink" title={o.name}>
                  {o.name}
                </span>
                <span className="flex items-center gap-1.5 text-caption whitespace-nowrap text-ink-3">
                  {t && (
                    <>
                      <MoneyText value={t.pricePerPaxUsd} currency="USD" hideSymbol />
                      <span>US$/khách</span>
                    </>
                  )}
                  {o.isSelected && multi && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-primary-ink">
                      <Check aria-hidden className="size-3" /> Vào tổng
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
        {multi && (
          <button
            type="button"
            role="tab"
            aria-selected={comparing}
            onClick={props.onCompare}
            className={cn(
              '-mb-px flex items-center gap-2 rounded-t-md border border-b-0 px-3 py-2 text-body font-semibold focus-visible:outline-2 focus-visible:outline-ring',
              comparing ? 'border-rule bg-sheet text-ink' : 'border-transparent text-ink-2 hover:bg-sheet-2',
            )}
          >
            <Columns3 aria-hidden className="size-4" /> So sánh
          </button>
        )}
        {editable && code && (
          <Button
            variant="outline"
            size="sm"
            className="mb-1.5 ml-1 border-dashed"
            disabled={pending}
            onClick={() => setCreating(true)}
          >
            <Plus aria-hidden /> {detail.options.length ? 'Thêm phương án' : 'Tạo phương án A'}
          </Button>
        )}
      </div>

      {multi && !comparing && active && (
        <div
          className={cn(
            'mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border-l-4 px-3 py-2 text-body',
            tone.edge,
            tone.wash,
          )}
        >
          <p className="min-w-0 flex-1 basis-80">
            Bạn đang xem và sửa{' '}
            <strong>
              Phương án {active.code} · {active.name}
            </strong>
            . Dòng <em className="font-semibold not-italic">Chung</em> thuộc mọi phương án, sửa sẽ đổi ở tất
            cả. Muốn sửa riêng, chọn ⋯ › Tách riêng.
            {props.savedAt && (
              <span className="ml-1 text-caption text-ink-3">Đã lưu lúc {formatTime(props.savedAt)}.</span>
            )}
          </p>
          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption text-ink-2">Dịch vụ thêm mới vào</span>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={props.mode}
                onValueChange={(v) => (v === 'active' || v === 'all') && props.onMode(v)}
                aria-label="Phạm vi dịch vụ thêm mới"
              >
                <ToggleGroupItem value="active">Chỉ phương án {active.code}</ToggleGroupItem>
                <ToggleGroupItem value="all">Mọi phương án</ToggleGroupItem>
              </ToggleGroup>
            </div>
          )}
          {editable && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => props.onEditItems(active)}
              >
                <ListChecks aria-hidden /> Chọn dịch vụ cho {active.code}
              </Button>
              {!active.isSelected && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => props.onSelect(active.code)}
                >
                  <Check aria-hidden /> Chọn {active.code} vào tổng
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {creating && code && (
        <CreateOptionForm
          detail={detail}
          code={code}
          source={activeCode ?? null}
          pending={pending}
          close={() => setCreating(false)}
          save={async (input) => {
            await props.onCreate(input);
            setCreating(false);
          }}
        />
      )}
    </section>
  );
}

function CreateOptionForm({
  detail,
  code,
  source,
  pending,
  close,
  save,
}: {
  detail: BackendQuotationDetail;
  code: string;
  source: string | null;
  pending: boolean;
  close: () => void;
  save: (input: { code: string; name: string; itemIds: number[] }) => Promise<void>;
}) {
  const [error, setError] = useState<Error | null>(null);
  const first = !detail.options.length;
  return (
    <WorkspaceForm
      title={`Thêm phương án ${code}`}
      description={
        first
          ? 'Phương án A gồm mọi dịch vụ đang có. Sau đó bạn có thể thêm phương án B, C để khách so sánh.'
          : 'Phương án mới bắt đầu bằng bản sao của một phương án có sẵn. Sau khi tạo, bạn chỉ cần sửa những dòng khác.'
      }
      submitLabel={`Tạo phương án ${code}`}
      pending={pending}
      error={error}
      close={close}
      submit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const from = String(data.get('source') ?? '');
        setError(null);
        save({
          code,
          name: String(data.get('name')).trim(),
          itemIds: cloneItemIds(detail, from === 'empty' ? null : from),
        }).catch((e: unknown) => setError(e instanceof Error ? e : new Error('Chưa tạo được phương án.')));
      }}
    >
      <FormField label="Tên phương án" wide>
        <input name="name" maxLength={150} required defaultValue={first ? 'Tiêu chuẩn' : ''} autoFocus />
      </FormField>
      {!first && (
        <fieldset className="col-span-full flex flex-col gap-2">
          <legend className="mb-1 text-caption text-ink-2">Bắt đầu từ</legend>
          {detail.options.map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-body">
              <input type="radio" name="source" value={o.code} defaultChecked={o.code === source} />
              Nhân bản phương án {o.code} · {o.name} ({o.itemIds.length} dịch vụ)
            </label>
          ))}
          <label className="flex items-center gap-2 text-body">
            <input type="radio" name="source" value="empty" />
            Để trống, tôi sẽ tự thêm dịch vụ
          </label>
        </fieldset>
      )}
    </WorkspaceForm>
  );
}
