import { ArrowRight, ChevronDown, LifeBuoy } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import mascotUrl from '@/assets/mascot/map_reading/frame_01.png';
import { modKeyLabel } from '@/components/common/KeyboardHint/mod-key';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DEPARTMENT_LABELS, ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import type { Permission } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { FAQ, FLOW, ROLE_GUIDES, SHORTCUT_TIPS, type RoleGuide } from '../help-content';

const GUIDES = [...ROLE_GUIDES].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-md border border-rule-strong bg-sheet px-1.5 font-mono text-caption text-ink-2">
      {children}
    </kbd>
  );
}

function GuideSteps({ guide, can }: { guide: RoleGuide; can: (p: Permission) => boolean }) {
  return (
    <ol className="flex flex-col">
      {guide.steps.map((step, i) => {
        const link = step.link && can(step.link.perm) ? step.link : null;
        return (
          <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Đường nối giữa các bước. */}
            {i < guide.steps.length - 1 && (
              <span aria-hidden className="absolute top-8 bottom-0 left-[15px] w-px bg-rule" />
            )}
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-primary-wash text-table font-semibold text-primary-ink tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <h3 className="text-body font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 max-w-[68ch] text-table text-ink-2">{step.detail}</p>
              {link && (
                <Button asChild variant="outline" size="sm" className="mt-2.5">
                  <Link to={link.to}>
                    {link.label} <ArrowRight aria-hidden />
                  </Link>
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Màn Trợ giúp: giúp nhân viên mới làm quen hệ thống theo đúng vai trò của mình. */
export function HelpPage() {
  const { user, can } = usePermissions();
  const role = user?.role ?? 'staff';
  const hasOwnGuide = GUIDES.some((g) => g.role === role);
  const shortcuts = SHORTCUT_TIPS.map((s) => (s.keys[0] === '⌘' ? { ...s, keys: [modKeyLabel(), 'K'] } : s));

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader title="Trợ giúp" description="Hướng dẫn làm quen hệ thống cho nhân viên mới." />

      <section
        aria-labelledby="help-welcome"
        className="flex items-center gap-5 rounded-xl border border-rule bg-sheet p-5 shadow-card"
      >
        <img
          src={mascotUrl}
          alt=""
          aria-hidden
          draggable={false}
          className="hidden size-24 shrink-0 select-none [image-rendering:pixelated] sm:block"
        />
        <div className="min-w-0">
          <h2 id="help-welcome" className="text-section text-ink">
            Chào {user?.shortName ?? user?.name ?? 'bạn'}!
          </h2>
          <p className="mt-1 text-body text-ink-2">
            Bạn đang dùng hệ thống với vai trò <strong className="text-ink">{ROLE_LABELS[role]}</strong>
            {user?.department ? ` · ${DEPARTMENT_LABELS[user.department]}` : ''}.{' '}
            {GUIDES.find((g) => g.role === role)?.summary}
          </p>
        </div>
      </section>

      <section aria-labelledby="help-flow" className="flex flex-col gap-3">
        <h2 id="help-flow" className="text-section text-ink">
          Hệ thống làm gì
        </h2>
        <ol className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
          {FLOW.map((step, i) => {
            const mine = (step.roles as readonly string[]).includes(role);
            return (
              <Fragment key={step.key}>
                <li
                  aria-current={mine ? 'step' : undefined}
                  className={cn(
                    'flex flex-col gap-1.5 rounded-xl border bg-sheet p-4 shadow-card',
                    mine ? 'border-primary bg-primary-wash' : 'border-rule',
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-caption font-semibold text-ink-3 tabular-nums">Bước {i + 1}</span>
                    {'optional' in step && step.optional && <Badge variant="neutral">Tuỳ chọn</Badge>}
                    {mine && <Badge variant="info">Bạn ở bước này</Badge>}
                  </div>
                  <h3 className="text-body font-semibold text-ink">{step.title}</h3>
                  <p className="text-table text-ink-2">{step.detail}</p>
                  <p className="mt-auto pt-1 text-caption text-ink-3">Người làm: {step.who}</p>
                </li>
                {i < FLOW.length - 1 && (
                  <li aria-hidden className="hidden place-items-center text-ink-3 md:grid">
                    <ArrowRight className="size-5" strokeWidth={1.75} />
                  </li>
                )}
              </Fragment>
            );
          })}
        </ol>
      </section>

      <section
        aria-labelledby="help-guide"
        className="flex flex-col gap-4 rounded-xl border border-rule bg-sheet p-5 shadow-card"
      >
        <div>
          <h2 id="help-guide" className="text-section text-ink">
            Bắt đầu với vai trò của bạn
          </h2>
          <p className="mt-1 text-table text-ink-3">
            Làm lần lượt các bước dưới đây. Nút mở màn chỉ hiện với màn bạn có quyền.
          </p>
        </div>
        <Tabs defaultValue={hasOwnGuide ? role : GUIDES[0].role}>
          {/* Màn hẹp: cuộn ngang thay vì xuống dòng (TabsList có chiều cao cố định). */}
          <TabsList className="max-w-full justify-start overflow-x-auto">
            {GUIDES.map((g) => (
              <TabsTrigger key={g.role} value={g.role}>
                {ROLE_LABELS[g.role]}
                {g.role === role && <span className="sr-only"> (vai trò của bạn)</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          {GUIDES.map((g) => (
            <TabsContent key={g.role} value={g.role} className="pt-4">
              <p className="mb-5 text-body text-ink-2">{g.summary}</p>
              <GuideSteps guide={g} can={can} />
            </TabsContent>
          ))}
        </Tabs>
      </section>

      <div className="grid gap-section-gap lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <section
          aria-labelledby="help-faq"
          className="rounded-xl border border-rule bg-sheet p-5 shadow-card"
        >
          <h2 id="help-faq" className="mb-2 text-section text-ink">
            Câu hỏi thường gặp
          </h2>
          <div className="divide-y divide-rule">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md py-2.5 text-body font-medium text-ink focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="max-w-[68ch] pb-3 text-table text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-section-gap">
          <section
            aria-labelledby="help-keys"
            className="rounded-xl border border-rule bg-sheet p-5 shadow-card"
          >
            <h2 id="help-keys" className="mb-3 text-section text-ink">
              Thao tác nhanh
            </h2>
            <ul className="flex flex-col gap-2.5">
              {shortcuts.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-3 text-table text-ink-2">
                  <span>{s.label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {s.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="help-support"
            className="flex gap-3 rounded-xl border border-rule bg-sheet p-5 shadow-card"
          >
            <LifeBuoy aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.75} />
            <div>
              <h2 id="help-support" className="text-body font-semibold text-ink">
                Cần hỗ trợ thêm?
              </h2>
              <p className="mt-1 text-table text-ink-2">
                Thiếu quyền, quên mật khẩu hoặc gặp lỗi: liên hệ Quản trị hệ thống của BBK.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
