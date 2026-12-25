"use client";

import { useActionState } from "react";
import type { AppSettings } from "@prisma/client";
import { saveSettingsAction } from "@/actions/admin/settings";
import { Checkbox, Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";

export function SettingsForm({ settings }: { settings: AppSettings }) {
  const [state, action] = useActionState(saveSettingsAction, {});
  const fe = state.fieldErrors ?? {};
  const num = (name: keyof AppSettings, label: string, hint: string, min: number, max: number) => (
    <Field label={label} name={name} error={fe[name]} hint={hint}>
      <Input name={name} type="number" min={min} max={max} defaultValue={state.values?.[name] ?? String(settings[name])} required error={fe[name]} />
    </Field>
  );
  return (
    <form action={action} className="space-y-8">
      <FormMessage state={state} />
      <fieldset className="space-y-5">
        <legend className="mb-4 font-display text-lg font-light">Сессии</legend>
        {num("maxSessionsPerUser", "Одновременных сессий на ученика", "При входе с нового устройства самая старая сессия завершается", 1, 20)}
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-lg font-light">Защита входа</legend>
        {num("loginMaxAttempts", "Неудачных попыток входа", "После этого email временно блокируется", 3, 50)}
        {num("loginLockMinutes", "Блокировка входа, мин", "Длительность блокировки", 1, 1440)}
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-lg font-light">Пароли уроков</legend>
        {num("lessonPasswordAttempts", "Попыток ввода пароля", "На один урок для одного ученика", 1, 50)}
        {num("lessonLockMinutes", "Блокировка ввода, мин", "После исчерпания попыток", 1, 1440)}
      </fieldset>
      <Checkbox name="requireEmailVerified" label="Требовать подтверждённый email для просмотра уроков" defaultChecked={state.values ? state.values.requireEmailVerified === "on" : settings.requireEmailVerified} />
      <SubmitButton>Сохранить настройки</SubmitButton>
    </form>
  );
}
