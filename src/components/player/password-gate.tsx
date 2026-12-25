"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { unlockLessonAction } from "@/actions/lessons";
import { Field, FormMessage, SubmitButton } from "@/components/ui/form";
import { PasswordInput } from "@/components/auth/password-input";

export function PasswordGate({ lessonId }: { lessonId: string }) {
  const [state, action] = useActionState(unlockLessonAction, {});
  const router = useRouter();

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <div className="glass grid aspect-video w-full place-items-center rounded-glass p-6">
      <form action={action} className="w-full max-w-sm space-y-5 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full border border-ivory/20 bg-ivory/5">
          <KeyRound className="size-6" strokeWidth={1.3} />
        </span>
        <div>
          <p className="font-display text-xl font-light">Урок защищён паролем</p>
          <p className="mt-2 text-sm text-ivory/55">Введите пароль, который выдал автор курса</p>
        </div>
        <input type="hidden" name="lessonId" value={lessonId} />
        <FormMessage state={state.ok ? {} : state} />
        <div className="text-left">
          <Field label="Пароль урока" name="password" error={state.fieldErrors?.password}>
            <PasswordInput name="password" autoComplete="off" required error={state.fieldErrors?.password} />
          </Field>
        </div>
        <SubmitButton className="w-full" pendingText="Проверяем…">
          Открыть урок
        </SubmitButton>
      </form>
    </div>
  );
}
