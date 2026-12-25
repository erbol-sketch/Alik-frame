"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/actions/auth";
import { Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email" error={state.fieldErrors?.email}>
        <Input name="email" defaultValue={state.values?.email} type="email" autoComplete="email" required error={state.fieldErrors?.email} />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Отправляем…">
        Отправить ссылку
      </SubmitButton>
    </form>
  );
}
