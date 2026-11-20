import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSaveContract } from '@/features/suppliers/hooks/use-suppliers';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { SheetFile } from '../../services/price-sheet.types';
import { SheetFilePane } from '../ContractPdfPanel/SheetFilePane';

/** Tài liệu tham khảo đã lưu theo tẻng dòng giá (URL nạm trong ghi chú điều kiện giá). */
export interface SavedPriceDoc {
  id: string | number;
  label: string;
  url: string;
}

interface PriceDocsPaneProps {
  /** HĐ giá của NCC — chọn một HĐ để gắn/xem bản scan. */
  contracts: ContractView[];
  /** HĐ đang chọn ở phần bối cảnh nhập giá (nếu có) — dùng làm giá trị mặc định. */
  defaultContractId?: string;
  editable: boolean;
  /**
   * File bảng giá NCC gửi về cho đợt nhập giá đang mở. Không có cột riêng trên DB nên URL được
   * lưu cùng ghi chú của dòng giá khi bấm Lưu — trang truyền vào state của chính nó.
   */
  sheetFile?: {
    file: SheetFile | null;
    onChange: (file: SheetFile | null) => void;
    /** Câu nhắc lưu ở dưới ô tải file. */
    hint: string;
  };
  savedDocs: SavedPriceDoc[];
}

/**
 * Khung tài liệu cho các trang nhập giá trực tiếp (cảnh điểm, visa) — bù phần mà bảng giá lưu trú
 * đã có trong `ContractPdfPanel`: tải lên và xem ngay bản scan hợp đồng, bảng giá NCC gửi về, cùng
 * danh sách tài liệu tham khảo đã lưu theo từng dòng giá.
 */
export function PriceDocsPane({
  contracts,
  defaultContractId,
  editable,
  sheetFile,
  savedDocs,
}: PriceDocsPaneProps) {
  const saveContract = useSaveContract();
  const [contractId, setContractId] = useState(
    defaultContractId && contracts.some((c) => c.id === defaultContractId)
      ? defaultContractId
      : (contracts[0]?.id ?? ''),
  );
  const [tab, setTab] = useState('contract');
  const contract = contracts.find((c) => c.id === contractId);

  const saveContractFile = (file: SheetFile | null) => {
    if (!contract) return;
    saveContract.mutate({
      id: contract.id,
      input: {
        supplierId: contract.supplierId,
        code: contract.code,
        kind: contract.kind,
        validFrom: contract.validFrom,
        validTo: contract.validTo,
        negotiating: contract.negotiating,
        note: contract.note,
        file: file ?? undefined,
        documentUrl: file?.url ?? null,
      },
    });
  };

  return (
    <section aria-label="Tài liệu giá" className="grid gap-3">
      <Tabs value={tab} onValueChange={setTab} className="gap-0 rounded-xl border border-rule bg-sheet">
        <TabsList
          variant="line"
          className="h-10 w-full shrink-0 justify-start overflow-x-auto rounded-none border-b border-rule px-2"
        >
          <TabsTrigger value="contract" className="flex-none">
            Hợp đồng
          </TabsTrigger>
          {sheetFile && (
            <TabsTrigger value="sheet-file" className="flex-none">
              Bảng giá NCC gửi
            </TabsTrigger>
          )}
          <TabsTrigger value="saved" className="flex-none">
            Đã lưu theo dòng giá
            <span className="text-caption font-normal text-ink-3 tabular-nums"> {savedDocs.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contract" className="flex min-h-[26rem] flex-col">
          {contracts.length === 0 ? (
            <p className="p-4 text-table text-ink-3">
              Nhà cung cấp chưa có hợp đồng giá nào để gắn bản scan.
            </p>
          ) : (
            <>
              <label className="flex items-center gap-2 border-b border-rule p-3 text-caption text-ink-2">
                Hợp đồng
                <select
                  className="h-9 min-w-56 rounded-md border border-rule bg-sheet px-2 text-table"
                  value={contractId}
                  onChange={(e) => setContractId(e.target.value)}
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.validFrom} → {c.validTo}
                    </option>
                  ))}
                </select>
              </label>
              <SheetFilePane
                kind="contract"
                file={contract?.file}
                editable={editable}
                saving={saveContract.isPending}
                onSave={saveContractFile}
              />
            </>
          )}
        </TabsContent>

        {sheetFile && (
          <TabsContent value="sheet-file" className="flex min-h-[26rem] flex-col">
            <SheetFilePane
              file={sheetFile.file ?? undefined}
              editable={editable}
              saving={false}
              onSave={sheetFile.onChange}
            />
            <p className="border-t border-rule p-3 text-caption text-ink-3">{sheetFile.hint}</p>
          </TabsContent>
        )}

        <TabsContent value="saved" className="min-h-40 p-3">
          {savedDocs.length === 0 ? (
            <p className="text-table text-ink-3">
              Chưa có dòng giá nào gắn tài liệu tham khảo. Tải file ở tab bên cạnh rồi lưu giá để gắn.
            </p>
          ) : (
            <ul className="grid gap-2">
              {savedDocs.map((d) => (
                <li key={d.id} className="flex min-w-0 items-center gap-2 text-table">
                  <span className="min-w-0 truncate">{d.label}</span>
                  <a
                    className="ml-auto shrink-0 text-primary underline"
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Xem tài liệu
                  </a>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
