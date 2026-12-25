"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/actions/auth";
import { Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";
import { PasswordInput } from "./password-input";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormMessage state={state} />
      <Field label="Email" name="email" error={fe.email}>
        <Input name="email" defaultValue={state.values?.email} type="email" autoComplete="email" required error={fe.email} placeholder="you@example.com" />
      </Field>
      <Field label="Пароль" name="password" error={fe.password}>
        <PasswordInput name="password" autoComplete="current-password" required error={fe.password} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm text-ivory/55 transition hover:text-ivory">
          Забыли пароль?
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Входим…">
        Войти
      </SubmitButton>
    </form>
  );
}
