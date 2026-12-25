"use client";

import { useActionState } from "react";
import { registerAction } from "@/actions/auth";
import { Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";
import { PasswordInput } from "./password-input";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Имя" name="firstName" error={fe.firstName}>
          <Input name="firstName" defaultValue={v.firstName} autoComplete="given-name" required error={fe.firstName} />
        </Field>
        <Field label="Фамилия" name="lastName" error={fe.lastName}>
          <Input name="lastName" defaultValue={v.lastName} autoComplete="family-name" required error={fe.lastName} />
        </Field>
      </div>
      <Field label="Email" name="email" error={fe.email}>
        <Input name="email" defaultValue={v.email} type="email" autoComplete="email" required error={fe.email} placeholder="you@example.com" />
      </Field>
      <Field label="Пароль" name="password" error={fe.password} hint="Минимум 8 символов, буквы и цифры">
        <PasswordInput name="password" autoComplete="new-password" required error={fe.password} />
      </Field>
      <Field label="Повторите пароль" name="confirmPassword" error={fe.confirmPassword}>
        <PasswordInput name="confirmPassword" autoComplete="new-password" required error={fe.confirmPassword} />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Создаём аккаунт…">
        Создать аккаунт
      </SubmitButton>
    </form>
  );
}
