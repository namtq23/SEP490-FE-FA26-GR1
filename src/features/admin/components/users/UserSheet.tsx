import { zodResolver } from '@hookform/resolvers/zod';
import { UserRound } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { USE_MOCK } from '@/lib/config';
import { ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSaveUser } from '../../hooks/use-admin';
import {
  USER_STATUS_DESCRIPTIONS,
  USER_STATUS_LABELS,
  type User,
  type UserStatus,
} from '../../services/user.types';
import { UserDepartmentField } from './UserDepartmentField';
import {
  toUserInput,
  toUserPatch,
  userFormValues,
  userSchema,
  type UserFormOutput,
  type UserFormValues,
} from './user-form';

interface UserSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User;
  users: User[];
}

const STATUSES = Object.keys(USER_STATUS_LABELS) as UserStatus[];

/** Sheet tạo/sửa người dùng (Quản trị › Người dùng). */
export function UserSheet({ open, onOpenChange, user, users }: UserSheetProps) {
  const schema = useMemo(() => userSchema(users, user), [users, user]);
  const form = useForm<UserFormValues, unknown, UserFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: userFormValues(user),
    mode: 'onChange',
  });
  const save = useSaveUser();
  const { user: me } = useAuth();
  /**
   * Không thêm/bớt quyền của quản trị viên khác; không cấp vai trò Quản trị cho người khác
   * (danh sách vai trò bỏ "Quản trị" trừ khi người đang sửa vốn là quản trị). BE cũng chặn.
   */
  const otherAdmin = !!user && user.role === 'admin' && user.id !== me?.id;
  const { errors, isDirty } = form.formState;
  const role = useWatch({ control: form.control, name: 'role' });
  const scoped = role === 'staff' || role === 'manager';

  useEffect(() => {
    if (open) form.reset(userFormValues(user));
  }, [open, user, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(user ? { id: user.id, input: toUserPatch(values, user) } : { input: toUserInput(values) }, {
      onSuccess: () => onOpenChange(false),
      onError: (error) => form.setError('status', { message: error.message }),
    }),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={user ? `Sửa ${user.name}` : 'Thêm người dùng'}
      description={
        user ? (
          <>
            Mã NV <span className="font-mono">{user.employeeCode}</span> · đổi vai trò có hiệu lực ngay ở
            phiên của người đó
          </>
        ) : USE_MOCK ? (
          'Mã NV tự cấp khi lưu. Người dùng đăng nhập bằng thẻ tài khoản demo.'
        ) : (
          'Mã NV tự cấp khi lưu (dạng BBK-0001). Mật khẩu tạm được gửi tới email của người dùng.'
        )
      }
      icon={UserRound}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          labelStyle="caps"
          id="user-name"
          label="Họ tên"
          required
          error={errors.name?.message}
          hint="Tên gọi trong câu chữ lấy chữ cuối, vd Phạm Ngọc Lan → Lan"
          className="sm:col-span-2"
        >
          <Input {...fieldA11y('user-name', errors.name?.message, true)} {...form.register('name')} />
        </FormField>
        <FormField
          labelStyle="caps"
          id="user-email"
          label="Email"
          required
          error={errors.email?.message}
          className="sm:col-span-2"
        >
          <Input
            type="email"
            {...fieldA11y('user-email', errors.email?.message)}
            {...form.register('email')}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="user-role"
          label="Vai trò"
          required
          error={errors.role?.message}
          hint={otherAdmin ? 'Không đổi được vai trò của quản trị viên khác' : undefined}
        >
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={otherAdmin}>
                <SelectTrigger className="w-full" {...fieldA11y('user-role', errors.role?.message)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_ORDER.filter((r) => r !== 'admin' || user?.role === 'admin').map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <UserDepartmentField form={form} scoped={scoped} />
        {/* BE chưa có cột chức danh: chỉ hiện ở chế độ mock, tránh nhập rồi bị bỏ âm thầm. */}
        {USE_MOCK && (
          <FormField
            labelStyle="caps"
            id="user-title"
            label="Phạm vi / chức danh"
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input
              {...fieldA11y('user-title', errors.title?.message)}
              {...form.register('title')}
              placeholder="Sale thị trường Đông Á"
            />
          </FormField>
        )}
        <FormField
          labelStyle="caps"
          id="user-status"
          label="Trạng thái"
          required
          error={errors.status?.message}
          className="sm:col-span-2"
        >
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className="flex flex-col gap-3"
                aria-label="Trạng thái"
                {...fieldA11y('user-status', errors.status?.message)}
              >
                {STATUSES.map((s) => (
                  <div key={s} className="flex items-start gap-2">
                    <RadioGroupItem
                      value={s}
                      id={`user-status-${s}`}
                      aria-describedby={`user-status-${s}-desc`}
                      className="mt-0.5"
                    />
                    <label htmlFor={`user-status-${s}`} className="flex flex-col text-table font-normal">
                      <span>{USER_STATUS_LABELS[s]}</span>
                      <span id={`user-status-${s}-desc`} className="text-caption text-ink-3">
                        {USER_STATUS_DESCRIPTIONS[s]}
                      </span>
                    </label>
                  </div>
                ))}
              </RadioGroup>
            )}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
