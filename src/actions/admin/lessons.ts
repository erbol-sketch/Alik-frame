"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { logActivity } from "@/lib/activity";
import { idSchema, lessonPasswordSchema, lessonSchema } from "@/lib/validation/admin";
import { formToObject, zodFieldErrors, type FormState, echoValues } from "@/lib/validation/form";
import { storage } from "@/lib/video/storage";
import { saveCover, withAdmin } from "./_shared";

function refresh(courseId: string, lessonId?: string) {
  revalidatePath(`/admin/courses/${courseId}`);
  if (lessonId) {
    revalidatePath(`/admin/courses/${courseId}/lessons/${lessonId}`);
    revalidatePath(`/dashboard/lessons/${lessonId}`);
  }
  revalidatePath("/dashboard");
}

async function saveLessonAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  let created: { id: string; courseId: string } | null = null;
  const result = await withAdmin(async (auth) => {
    const lessonId = fd.get("lessonId") ? idSchema.parse(fd.get("lessonId")) : null;
    const courseId = idSchema.parse(fd.get("courseId"));
    const parsed = lessonSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };
    const d = parsed.data;

    let coverKey: string | null;
    try {
      coverKey = await saveCover(fd.get("cover"));
    } catch (e) {
      return { fieldErrors: { cover: (e as Error).message } };
    }

    const data = {
      title: d.title,
      description: d.description,
      durationSec: d.durationMin * 60 + d.durationSec,
      isOpen: d.isOpen,
      isFree: d.isFree,
      ...(coverKey ? { coverKey } : {}),
    };

    if (lessonId) {
      const prev = await db.lesson.findFirst({ where: { id: lessonId, courseId }, select: { coverKey: true } });
      if (!prev) return { error: "Урок не найден" };
      await db.lesson.update({ where: { id: lessonId }, data });
      if (coverKey && prev.coverKey) await storage().remove(prev.coverKey);
      await logActivity({ type: "LESSON_UPDATED", actorId: auth.user.id, courseId, lessonId, message: `Урок «${d.title}» изменён` });
      refresh(courseId, lessonId);
    } else {
      const course = await db.course.findUnique({ where: { id: courseId }, select: { id: true } });
      if (!course) return { error: "Курс не найден" };
      const last = await db.lesson.aggregate({ where: { courseId }, _max: { position: true } });
      const lesson = await db.lesson.create({ data: { ...data, courseId, position: (last._max.position ?? 0) + 1 }, select: { id: true } });
      created = { id: lesson.id, courseId };
      await logActivity({ type: "LESSON_CREATED", actorId: auth.user.id, courseId, lessonId: lesson.id, message: `Создан урок «${d.title}»` });
      refresh(courseId);
    }
    return { ok: true, message: "Урок сохранён" };
  });
  if (created) {
    const c = created as { id: string; courseId: string };
    redirect(`/admin/courses/${c.courseId}/lessons/${c.id}`);
  }
  return result;
}

export async function setLessonPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const lessonId = idSchema.parse(fd.get("lessonId"));
    const parsed = lessonPasswordSchema.safeParse({ password: fd.get("password") });
    if (!parsed.success) return { fieldErrors: { password: parsed.error.issues[0]?.message ?? "Ошибка" } };

    const lesson = await db.lesson.update({
      where: { id: lessonId },
      // Bumping the version invalidates every earlier unlock — students must enter the new password.
      data: { passwordHash: await hashPassword(parsed.data.password), passwordVersion: { increment: 1 } },
      select: { courseId: true, title: true },
    });
    await logActivity({ type: "LESSON_PASSWORD_CHANGED", actorId: auth.user.id, lessonId, courseId: lesson.courseId, message: `Пароль урока «${lesson.title}» установлен/изменён` });
    refresh(lesson.courseId, lessonId);
    return { ok: true, message: "Пароль сохранён. Ученикам нужно будет ввести новый пароль." };
  });
}

export async function removeLessonPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const lessonId = idSchema.parse(fd.get("lessonId"));
    const lesson = await db.lesson.update({
      where: { id: lessonId },
      data: { passwordHash: null, passwordVersion: { increment: 1 } },
      select: { courseId: true, title: true },
    });
    await logActivity({ type: "LESSON_PASSWORD_CHANGED", actorId: auth.user.id, lessonId, courseId: lesson.courseId, message: `Пароль урока «${lesson.title}» снят` });
    refresh(lesson.courseId, lessonId);
    return { ok: true, message: "Пароль снят" };
  });
}

export async function toggleLessonOpenAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const lessonId = idSchema.parse(fd.get("lessonId"));
    const current = await db.lesson.findUnique({ where: { id: lessonId }, select: { isOpen: true } });
    if (!current) return { error: "Урок не найден" };
    const lesson = await db.lesson.update({ where: { id: lessonId }, data: { isOpen: !current.isOpen }, select: { courseId: true, title: true, isOpen: true } });
    await logActivity({ type: "LESSON_UPDATED", actorId: auth.user.id, lessonId, courseId: lesson.courseId, message: `Урок «${lesson.title}» ${lesson.isOpen ? "открыт" : "закрыт"}` });
    refresh(lesson.courseId, lessonId);
    return { ok: true, message: lesson.isOpen ? "Урок открыт" : "Урок закрыт для всех учеников" };
  });
}

const moveSchema = z.object({ lessonId: idSchema, dir: z.enum(["up", "down"]) });

export async function moveLessonAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async () => {
    const parsed = moveSchema.safeParse({ lessonId: fd.get("lessonId"), dir: fd.get("dir") });
    if (!parsed.success) return { error: "Некорректный запрос" };
    const lesson = await db.lesson.findUnique({ where: { id: parsed.data.lessonId }, select: { id: true, courseId: true } });
    if (!lesson) return { error: "Урок не найден" };

    const ordered = await db.lesson.findMany({ where: { courseId: lesson.courseId }, orderBy: [{ position: "asc" }, { createdAt: "asc" }], select: { id: true } });
    const i = ordered.findIndex((l) => l.id === lesson.id);
    const j = parsed.data.dir === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= ordered.length) return { ok: true };
    [ordered[i], ordered[j]] = [ordered[j]!, ordered[i]!];

    // Renumber 1..n so positions stay dense and lesson numbers on cards match.
    await db.$transaction(ordered.map((l, idx) => db.lesson.update({ where: { id: l.id }, data: { position: idx + 1 } })));
    refresh(lesson.courseId);
    return { ok: true };
  });
}

export async function deleteLessonAction(_: FormState, fd: FormData): Promise<FormState> {
  let courseId: string | null = null;
  const result = await withAdmin(async (auth) => {
    const lessonId = idSchema.parse(fd.get("lessonId"));
    const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { courseId: true, title: true, videoKey: true, coverKey: true } });
    if (!lesson) return { error: "Урок не найден" };
    await db.lesson.delete({ where: { id: lessonId } });
    await Promise.all([lesson.videoKey, lesson.coverKey].filter(Boolean).map((k) => storage().remove(k!)));

    const rest = await db.lesson.findMany({ where: { courseId: lesson.courseId }, orderBy: { position: "asc" }, select: { id: true } });
    await db.$transaction(rest.map((l, idx) => db.lesson.update({ where: { id: l.id }, data: { position: idx + 1 } })));

    await logActivity({ type: "LESSON_DELETED", level: "WARNING", actorId: auth.user.id, courseId: lesson.courseId, message: `Урок «${lesson.title}» удалён` });
    courseId = lesson.courseId;
    refresh(lesson.courseId);
    return { ok: true };
  });
  if (courseId) redirect(`/admin/courses/${courseId}`);
  return result;
}

export async function saveLessonAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await saveLessonAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}
