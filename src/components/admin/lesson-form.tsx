"use client";

import { useActionState } from "react";
import { saveLessonAction } from "@/actions/admin/lessons";
import { Checkbox, Field, FormMessage, Input, SubmitButton, Textarea } from "@/components/ui/form";

type Lesson = { id: string; title: string; description: string; durationSec: number; isOpen: boolean; isFree: boolean };

export function LessonForm({ courseId, lesson }: { courseId: string; lesson?: Lesson }) {
  const [state, action] = useActionState(saveLessonAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values;
  const val = (k: string, fallback: string | number | undefined) => v?.[k] ?? (fallback == null ? "" : String(fallback));
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="courseId" value={courseId} />
      {lesson && <input type="hidden" name="lessonId" value={lesson.id} />}
      <FormMessage state={state} />
      <Field label="Название урока" name="title" error={fe.title}>
        <Input name="title" defaultValue={val("title", lesson?.title)} required error={fe.title} />
      </Field>
      <Field label="Описание" name="description">
        <Textarea name="description" defaultValue={val("description", lesson?.description)} rows={5} />
      </Field>
      <div className="grid grid-cols-2 gap-5">
        <Field label="Минуты" name="durationMin" error={fe.durationMin}>
          <Input name="durationMin" type="number" min={0} max={600} defaultValue={val("durationMin", lesson ? Math.floor(lesson.durationSec / 60) : 0)} />
        </Field>
        <Field label="Секунды" name="durationSec" error={fe.durationSec}>
          <Input name="durationSec" type="number" min={0} max={59} defaultValue={val("durationSec", lesson ? lesson.durationSec % 60 : 0)} />
        </Field>
      </div>
      <Field label="Обложка" name="cover" error={fe.cover} hint="JPG, PNG или WebP до 5 МБ">
        <Input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="py-2.5 file:mr-4 file:rounded-full file:border-0 file:bg-ivory file:px-4 file:py-1.5 file:text-xs file:text-midnight" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Checkbox name="isOpen" label="Урок открыт" hint="Снимите, чтобы закрыть урок для всех" defaultChecked={v ? v.isOpen === "on" : (lesson?.isOpen ?? true)} />
        <Checkbox name="isFree" label="Пробный урок" hint="Доступен без покупки курса" defaultChecked={v ? v.isFree === "on" : lesson?.isFree} />
      </div>
      <SubmitButton>{lesson ? "Сохранить урок" : "Создать урок"}</SubmitButton>
    </form>
  );
}
