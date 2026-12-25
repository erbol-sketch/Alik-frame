"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordAction } from "@/actions/auth";
import { buttonClass } from "@/components/ui/button";
import { Field, FormMessage, SubmitButton } from "@/components/ui/form";
import { PasswordInput } from "./password-input";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok)
    return (
      <div className="space-y-5">
        <FormMessage state={state} />
        <Link href="/login" className={buttonClass("primary", "lg", "w-full")}>
          Перейти ко входу
        </Link>
      </div>
    );
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <Field label="Новый пароль" name="password" error={fe.password} hint="Минимум 8 символов, буквы и цифры">
        <PasswordInput name="password" autoComplete="new-password" required error={fe.password} />
      </Field>
      <Field label="Повторите пароль" name="confirmPassword" error={fe.confirmPassword}>
        <PasswordInput name="confirmPassword" autoComplete="new-password" required error={fe.confirmPassword} />
      </Field>
      <SubmitButton className="w-full" size="lg">
        Сохранить пароль
      </SubmitButton>
    </form>
  );
}
