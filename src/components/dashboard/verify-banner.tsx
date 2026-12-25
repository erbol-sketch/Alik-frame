"use client";

import { useActionState } from "react";
import { MailWarning } from "lucide-react";
import { resendVerificationAction } from "@/actions/auth";
import { SubmitButton } from "@/components/ui/form";

export function VerifyBanner({ email }: { email: string }) {
  const [state, action] = useActionState(resendVerificationAction, {});
  return (
    <div className="glass mb-8 flex flex-col gap-4 rounded-glass border-warning/25 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <MailWarning className="mt-0.5 size-5 shrink-0 text-warning" strokeWidth={1.5} />
        <div>
          <p className="text-sm">Подтвердите email, чтобы смотреть уроки</p>
          <p className="mt-1 text-xs text-ivory/50">
            {state.message ?? state.error ?? `Мы отправили письмо на ${email}. Проверьте папку «Спам».`}
          </p>
        </div>
      </div>
      <form action={action}>
        <SubmitButton variant="outline" size="sm" pendingText="Отправляем…">
          Отправить ещё раз
        </SubmitButton>
      </form>
    </div>
  );
}
