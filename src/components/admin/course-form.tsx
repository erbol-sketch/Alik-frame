"use client";

import { useActionState } from "react";
import { saveCourseAction } from "@/actions/admin/courses";
import { Checkbox, Field, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";

type Course = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  description: string;
  priceCents: number;
  currency: string;
  isPublished: boolean;
};

export function CourseForm({ course }: { course?: Course }) {
  const [state, action] = useActionState(saveCourseAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values;
  const val = (k: string, fallback: string | number | undefined | null) => v?.[k] ?? (fallback == null ? "" : String(fallback));
  return (
    <form action={action} className="space-y-5">
      {course && <input type="hidden" name="courseId" value={course.id} />}
      <FormMessage state={state} />
      <Field label="Название" name="title" error={fe.title}>
        <Input name="title" defaultValue={val("title", course?.title)} required error={fe.title} />
      </Field>
      <Field label="Подзаголовок" name="subtitle" error={fe.subtitle}>
        <Input name="subtitle" defaultValue={val("subtitle", course?.subtitle)} />
      </Field>
      <Field label="Адрес (slug)" name="slug" error={fe.slug} hint="Латиница и дефис. Пусто — создать из названия">
        <Input name="slug" defaultValue={val("slug", course?.slug)} error={fe.slug} />
      </Field>
      <Field label="Описание" name="description" error={fe.description}>
        <Textarea name="description" defaultValue={val("description", course?.description)} rows={6} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Стоимость" name="price" error={fe.price}>
          <Input name="price" type="number" min={0} step="1" defaultValue={val("price", course ? course.priceCents / 100 : 0)} error={fe.price} />
        </Field>
        <Field label="Валюта" name="currency">
          <Select name="currency" defaultValue={val("currency", course?.currency ?? "KZT")}>
            <option value="KZT">₸ KZT</option>
            <option value="RUB">₽ RUB</option>
            <option value="USD">$ USD</option>
            <option value="EUR">€ EUR</option>
          </Select>
        </Field>
      </div>
      <Field label="Обложка" name="cover" error={fe.cover} hint="JPG, PNG или WebP до 5 МБ">
        <Input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="py-2.5 file:mr-4 file:rounded-full file:border-0 file:bg-ivory file:px-4 file:py-1.5 file:text-xs file:text-midnight" />
      </Field>
      <Checkbox name="isPublished" label="Опубликован" hint="Курс виден ученикам и на главной странице" defaultChecked={v ? v.isPublished === "on" : course?.isPublished} />
      <SubmitButton>{course ? "Сохранить курс" : "Создать курс"}</SubmitButton>
    </form>
  );
}
