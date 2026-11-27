import { ApiBuilderHeader } from './ApiBuilderHeader';
import { useState } from 'react';

import { Banner } from '@/components/common/Banner';

import { Button } from '@/components/ui/button';
import { useQuotationAccess } from '../../hooks/use-quotation-access';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import { useBuilderView } from '../../hooks/use-builder-view';
import { toApiBuilderModel } from '../../services/quotation-builder.adapter';
import { toApiItemPatch } from '../../services/quotation-builder-patch';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';

import { GroupInfoStrip } from '../header/GroupInfoStrip';
import { ItineraryTable } from '../itinerary/ItineraryTable';
import { BottomSummary } from '../summary/BottomSummary';
import { useApiWorkspaceControls } from './ApiWorkspaceControls';
import { jumpToIssue } from './send-check-jump';

import { ApiOptionComparison } from './ApiOptionComparison';
import { ApiStatusBanner } from './ApiStatusBanner';
import { PriceDrawer } from '../drawer/PriceDrawer';
import { useApiBuilderDrawer } from '../../hooks/use-api-builder-drawer';
import { useQuotationPricing } from '../../hooks/use-quotation-pricing';
import { ApiPricingPanel } from './ApiPricingPanel';
import { useApiRuleToggle } from './use-api-rule-toggle';
import { useQuotationApprovalRights } from '../../hooks/use-quotation-approval';
import styles from '../QuoteBuilder.module.css';

type Props = { quote: Quotation; detail: BackendQuotationDetail };

/** Both environments share ItineraryTable, GroupInfoStrip and BottomSummary. */
export function ApiQuotationView(props: Props) {
  // Chuỗi giá theo quy tắc (BE); trong lúc tải, bảng vẫn hiện số tổng đã lưu.
  const pricing = useQuotationPricing(props.quote.id);
  try {
    const model = toApiBuilderModel(props.quote, props.detail, pricing.data);
    return <StoredQuoteBuilder {...props} model={model} />;
  } catch (error) {
    return (
      <IncompleteQuote
        {...props}
        message={error instanceof Error ? error.message : 'Thiếu dữ liệu lịch trình.'}
      />
    );
  }
}

function IncompleteQuote({ quote, detail, message }: Props & { message: string }) {
  const controls = useApiWorkspaceControls(quote.id, detail);
  const editable =
    useQuotationAccess(quote).canManage && !detail.sentAt && detail.approvalStatus !== 'PENDING';
  return (
    <div className={styles.root}>
      <ApiStatusBanner quote={quote} detail={detail} />
      <Banner variant="warning" title="Cần bổ sung thông tin dịch vụ" detail={message} />
      {editable &&
        detail.items
          .filter((i) => !i.serviceCategory)
          .map((item) => (
            <Button key={item.id} variant="outline" onClick={() => controls.open({ kind: 'item', item })}>
              Phân loại · {item.name}
            </Button>
          ))}
      {controls.dialog}
    </div>
  );
}

function StoredQuoteBuilder({
  quote: base,
  detail,
  model,
}: Props & { model: ReturnType<typeof toApiBuilderModel> }) {
  const { quote, calculation } = model;
  const segments = useSegments();
  // Quyền theo báo giá gốc (có apiDetail): người tạo hoặc người được cấp (#110).
  const access = useQuotationAccess(base);
  const canManage = access.canManage;
  const approvalRights = useQuotationApprovalRights(quote.id);
  const rights = { ...approvalRights, isOwner: String(approvalRights.userId) === String(quote.ownerId) };
  // Chờ Quản lý duyệt → khoá sửa (BE cũng chặn); rút yêu cầu duyệt để sửa tiếp.
  const editable =
    canManage &&
    !detail.sentAt &&
    ['DRAFT', 'READY'].includes(detail.status) &&
    detail.approvalStatus !== 'PENDING';
  const view = useBuilderView(quote);
  const controls = useApiWorkspaceControls(quote.id, detail, (issue) =>
    jumpToIssue(view.jump, quote, detail, issue),
  );
  const drawer = useApiBuilderDrawer(detail, controls.act);
  const rawItem = (id: string) => detail.items.find((i) => i.id === Number(id.split('@')[0]));
  const select = (code: string) => {
    const option = detail.options.find((o) => o.code === code);
    if (option) controls.run({ kind: 'select', optionId: option.id });
  };
  const [comparing, setComparing] = useState(false);
  const pricing = useQuotationPricing(base.id);
  const rules = useApiRuleToggle(controls.run);
  return (
    <div className={styles.root}>
      <ApiBuilderHeader
        quote={quote}
        detail={detail}
        controls={controls}
        editable={editable}
        canManage={canManage}
        rights={rights}
        canShare={access.canShare}
        isCollaborator={access.isCollaborator}
      />
      <GroupInfoStrip
        quote={quote}
        segments={segments.data ?? []}
        partners={[]}
        editable={editable && !controls.pending}
        onLiveChange={() => {}}
        onRequestEdit={() => controls.open({ kind: 'header' })}
      />
      {!!detail.unpricedItemIds?.length && (
        <>
          <Banner
            variant="warning"
            title={`${detail.unpricedItemIds.length} dịch vụ chờ giá · chưa cộng vào tổng`}
            detail="Nhập giá đã xác nhận cho từng dịch vụ trước khi gửi báo giá."
          />
          <div className="flex flex-wrap gap-2">
            {detail.items
              .filter((i) => detail.unpricedItemIds?.includes(i.id))
              .map((item) => (
                <Button
                  key={item.id}
                  variant="outline"
                  size="sm"
                  disabled={!editable}
                  onClick={() => controls.open({ kind: 'item', item })}
                >
                  Nhập giá · {item.name}
                </Button>
              ))}
          </div>
        </>
      )}
      <ApiPricingPanel
        quotationId={base.id}
        detail={detail}
        startDate={detail.startDate}
        pricing={pricing.data}
        editable={editable}
        pending={controls.pending}
        run={controls.run}
        toggle={(ruleId, enabled, name) => rules.toggle(ruleId, enabled, name)}
      />
      {comparing ? (
        <ApiOptionComparison
          quote={quote}
          detail={detail}
          calculation={calculation}
          editable={editable && !controls.pending}
          select={select}
          back={() => setComparing(false)}
        />
      ) : (
        <ItineraryTable
          quote={quote}
          calculation={calculation}
          floorPct={pricing.data?.marginFloorPct ?? null}
          editable={editable && !controls.pending}
          selectedDay={view.selectedDay}
          collapsed={view.collapsed}
          highlightId={view.highlightId}
          regionNames={new Map()}
          onSelectDay={view.setSelectedDay}
          onToggleDay={view.toggleDay}
          onToggleAll={view.toggleAll}
          onAdd={drawer.open}
          onAddDay={() =>
            controls.open({ kind: 'day', dayNumber: quote.days + 1, title: '', description: null })
          }
          onEditDay={(day) =>
            day.dayNo > 0 &&
            controls.open({
              kind: 'day',
              dayNumber: day.dayNo,
              title: day.title,
              description: day.note ?? null,
              administrativeAreaId: day.areaId ?? null,
              nights: day.nights ?? 0,
            })
          }
          onEdit={(id, patch) => {
            const item = rawItem(id);
            if (item)
              controls.run({ kind: 'item', itemId: item.id, input: toApiItemPatch(item, patch, detail) });
          }}
          onSelectOption={(item) =>
            select(calculation.items.find((c) => c.itemId === item.id)?.option ?? quote.selectedOption)
          }
          onMove={(id, dayNo) => {
            const item = rawItem(id);
            if (item) controls.run({ kind: 'item', itemId: item.id, input: { dayNumber: dayNo } });
          }}
          onDuplicate={(id) => {
            const item = rawItem(id);
            if (item) controls.run({ kind: 'duplicate', itemId: item.id });
          }}
          onRemove={(id) => {
            const item = rawItem(id);
            if (item) controls.run({ kind: 'remove', itemId: item.id });
          }}
          onDetail={(item) => {
            const raw = rawItem(item.id);
            if (raw) controls.open({ kind: 'item', item: raw });
          }}
          onPeek={(item) => {
            // Mở hồ sơ NCC ở tab mới để không rời báo giá đang soạn.
            if (item.supplierId) window.open(`/suppliers/${item.supplierId}`, '_blank', 'noopener');
          }}
          onToggleRule={(item, adjustment, enabled) => {
            const raw = rawItem(item.id);
            if (raw) rules.toggle(Number(adjustment.ruleId), enabled, adjustment.ruleName, raw.id, raw.name);
          }}
        />
      )}
      <BottomSummary
        quote={quote}
        calculation={calculation}
        floorPct={pricing.data?.marginFloorPct ?? null}
        editable={editable && !controls.pending}
        onSelect={select}
        onCompare={() => setComparing(true)}
        compareLabel="So sánh chi tiết phương án"
      >
        {editable && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-rule pt-3">
            {detail.options.map((option) => (
              <Button
                size="sm"
                variant="outline"
                key={option.id}
                disabled={controls.pending}
                onClick={() => controls.open({ kind: 'optionItems', option })}
              >
                Dịch vụ phương án {option.code}
              </Button>
            ))}
            {detail.options.length < 3 && (
              <Button
                size="sm"
                variant="outline"
                disabled={controls.pending}
                onClick={() => controls.open({ kind: 'option' })}
              >
                + Thêm phương án
              </Button>
            )}
          </div>
        )}
      </BottomSummary>
      {controls.dialog}
      {rules.dialog}
      <PriceDrawer
        open={drawer.drawer.open}
        onOpenChange={(open) => drawer.setDrawer((d) => ({ ...d, open }))}
        quote={quote}
        dayNo={drawer.drawer.dayNo}
        initialType={drawer.drawer.type}
        segmentName={segments.data?.find((s) => s.id === quote.segmentId)?.name}
        onAddManual={drawer.addManual}
        onAddRates={drawer.addRates}
        onAdded={(ids) => {
          drawer.setDrawer((d) => ({ ...d, open: false }));
          if (ids[0]) view.showItem(ids[0]);
        }}
      />
      <span className="sr-only">Dữ liệu báo giá {base.id} từ máy chủ</span>
    </div>
  );
}
