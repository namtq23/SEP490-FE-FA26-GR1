import { useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch, type Resolver } from 'react-hook-form';
import { Users } from 'lucide-react';
import { EditSheet } from '@/components/common/EditSheet';
import { EvisaDatalists, EvisaFieldInput } from './EvisaFieldInput';
import { SHARED_KEYS, sharedDefaults, type GuestFormValues, type SharedKey } from './evisa-form';
import { profileIssues } from './evisa-schema';
import { emptyProfile } from './guest-profile';
import { sharedPatches, sharedEditable } from './shared-apply';
import type { Detail } from './types';

const TRIP: SharedKey[] = [
  'visaEntryType',
  'purposeOfEntry',
  'visaValidFrom',
  'visaValidUntil',
  'entryDate',
  'exitDate',
  'entryCheckpoint',
  'exitCheckpoint',
  'temporaryProvince',
  'temporaryAddress',
];
const OTHER: SharedKey[] = [
  'registrationEmail',
  'passportType',
  'passportIssuingAuthority',
  'hostName',
  'hostPhone',
  'hostAddress',
];

/** Chỉ kiểm tra các ô chung (ngày, 90 ngày, email, điện thoại…), không bắt họ tên / quốc tịch. */
const sharedResolver: Resolver<GuestFormValues> = async (values) => {
  const issues = profileIssues(values.profile).filter((i) => SHARED_KEYS.includes(i.path as SharedKey));
  if (!issues.length) return { values, errors: {} };
  const profile: Record<string, { type: string; message: string }> = {};
  for (const i of issues) profile[i.path] ??= { type: 'validate', message: i.message };
  return { values: {}, errors: { profile } as never };
};

/**
 * "Thông tin chung của đoàn": nhập một lần ngày đi, cửa khẩu, lưu trú, email nhận kết quả, cơ quan cấp hộ
 * chiếu… rồi áp cho các khách (mặc định chỉ điền ô trống). Khách mới cũng được điền sẵn theo các giá trị này.
 */
export function GroupSharedSheet({
  open,
  onOpenChange,
  group,
  update,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: Detail;
  update: (guestId: number, input: object) => Promise<unknown>;
}) {
  const initial = useMemo(
    () => ({
      fullName: '',
      nationality: '',
      needsVisa: true,
      documentNote: '',
      profile: { ...emptyProfile, ...sharedDefaults(group) },
    }),
    [group],
  );
  return (
    open && (
      <SharedForm
        key={group.id}
        initial={initial}
        group={group}
        update={update}
        onClose={() => onOpenChange(false)}
      />
    )
  );
}

function SharedForm({
  initial,
  group,
  update,
  onClose,
}: {
  initial: GuestFormValues;
  group: Detail;
  update: (guestId: number, input: object) => Promise<unknown>;
  onClose: () => void;
}) {
  const form = useForm<GuestFormValues>({
    defaultValues: initial,
    resolver: sharedResolver,
    mode: 'onTouched',
  });
  const profile = useWatch({ control: form.control, name: 'profile' });
  const [overwrite, setOverwrite] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [report, setReport] = useState<{ ok: number; failed: string[] } | null>(null);
  const values = Object.fromEntries(SHARED_KEYS.map((k) => [k, String(profile[k] ?? '')]));
  const patches = sharedPatches(group.guests, values, overwrite);
  const ready = patches.filter((p) => p.guest.visaStatus === 'READY').length;
  const locked = group.guests.length - group.guests.filter(sharedEditable).length;

  const apply = form.handleSubmit(async () => {
    setReport(null);
    const failed: string[] = [];
    let ok = 0;
    // Tuần tự: mỗi khách một lần sửa có kèm bản trước (`previous`) để BE phát hiện sửa đồng thời.
    for (const [i, p] of patches.entries()) {
      setProgress({ done: i, total: patches.length });
      if (await update(p.guest.id, p.input)) ok++;
      else failed.push(p.guest.fullName);
    }
    setProgress(null);
    setReport({ ok, failed });
    if (!failed.length) form.reset(form.getValues());
  });

  return (
    <FormProvider {...form}>
      <EditSheet
        open
        onOpenChange={(next) => !next && !progress && onClose()}
        title="Thông tin chung của đoàn"
        description={`${group.name} · nhập một lần, áp cho các khách; khách mới cũng điền sẵn theo đây.`}
        icon={Users}
        size="drawer"
        dirty={form.formState.isDirty}
        onSubmit={(e) => void apply(e)}
        submitting={!!progress}
        submitLabel={patches.length ? `Áp dụng cho ${patches.length} khách` : 'Không có khách cần cập nhật'}
        footerStart={
          <label className="flex items-center gap-2 text-caption text-ink-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={overwrite}
              disabled={!!progress}
              onChange={(e) => setOverwrite(e.target.checked)}
            />
            Ghi đè cả ô khách đã nhập khác
          </label>
        }
      >
        <EvisaDatalists />
        <div className="grid gap-5">
          <Section title="Visa & chuyến đi" keys={TRIP} groupId={group.id} disabled={!!progress} />
          <Section title="Hồ sơ & bên đón tiếp" keys={OTHER} groupId={group.id} disabled={!!progress} />
          <div className="grid gap-1 rounded-md bg-sheet-2 px-3 py-2 text-caption text-ink-2" role="status">
            {progress ? (
              <span>
                Đang cập nhật {progress.done + 1}/{progress.total} khách…
              </span>
            ) : (
              <>
                <span>
                  {patches.length
                    ? `Sẽ cập nhật ${patches.length}/${group.guests.length} khách (${overwrite ? 'ghi đè giá trị khác' : 'chỉ điền ô đang trống'}).`
                    : 'Các khách đã có đủ những thông tin này — không cần cập nhật.'}
                </span>
                {ready > 0 && (
                  <span className="text-danger">
                    {ready} khách đang “Đủ hồ sơ” sẽ chuyển về “Thiếu hồ sơ” để kiểm tra và đối chiếu lại.
                  </span>
                )}
                {locked > 0 && <span>{locked} khách đang xử lý visa không bị thay đổi.</span>}
              </>
            )}
            {report && (
              <span className={report.failed.length ? 'text-danger' : 'text-success'}>
                Đã cập nhật {report.ok} khách.
                {report.failed.length > 0 &&
                  ` Chưa cập nhật được: ${report.failed.join(', ')} — mở hồ sơ từng khách để xem lỗi.`}
              </span>
            )}
          </div>
        </div>
      </EditSheet>
    </FormProvider>
  );
}

function Section({
  title,
  keys,
  groupId,
  disabled,
}: {
  title: string;
  keys: SharedKey[];
  groupId: number;
  disabled: boolean;
}) {
  return (
    <section className="grid gap-3">
      <h3 className="text-body-sm font-semibold text-ink">{title}</h3>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {keys.map((key) => (
          <EvisaFieldInput
            key={key}
            name={key}
            groupId={groupId}
            disabled={disabled}
            onBusyChange={() => {}}
          />
        ))}
      </div>
    </section>
  );
}
