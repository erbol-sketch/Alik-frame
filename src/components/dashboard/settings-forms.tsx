"use client";

import { useActionState } from "react";
import { changePasswordAction, revokeOtherSessionsAction, updateProfileAction } from "@/actions/profile";
import { Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";
import { PasswordInput } from "@/components/auth/password-input";

export function ProfileForm({ firstName, lastName, email }: { firstName: string; lastName: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Имя" name="firstName" error={fe.firstName}>
          <Input name="firstName" defaultValue={firstName} required error={fe.firstName} />
        </Field>
        <Field label="Фамилия" name="lastName" error={fe.lastName}>
          <Input name="lastName" defaultValue={lastName} required error={fe.lastName} />
        </Field>
      </div>
      <Field label="Email" name="email-readonly" hint="Email изменить нельзя — он используется для входа и маркировки видео">
        <Input name="email-readonly" value={email} disabled readOnly className="opacity-60" />
      </Field>
      <SubmitButton>Сохранить</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Текущий пароль" name="currentPassword" error={fe.currentPassword}>
        <PasswordInput name="currentPassword" autoComplete="current-password" required error={fe.currentPassword} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Новый пароль" name="password" error={fe.password}>
          <PasswordInput name="password" autoComplete="new-password" required error={fe.password} />
        </Field>
        <Field label="Повторите" name="confirmPassword" error={fe.confirmPassword}>
          <PasswordInput name="confirmPassword" autoComplete="new-password" required error={fe.confirmPassword} />
        </Field>
      </div>
      <SubmitButton>Изменить пароль</SubmitButton>
    </form>
  );
}

export function RevokeSessionsForm() {
  const [state, action] = useActionState(revokeOtherSessionsAction, {});
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <SubmitButton variant="outline" size="sm">
        Завершить другие сессии
      </SubmitButton>
    </form>
  );
}
