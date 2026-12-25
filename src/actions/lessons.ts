"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getAuth } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { logActivity } from "@/lib/activity";
import { getRequestMeta } from "@/lib/security/request";
import { formatRetry, hitRateLimit, peekRateLimit, resetRateLimit } from "@/lib/security/rate-limit";
import type { FormState } from "@/lib/validation/form";
import { decideLessonAccess, lessonAccessSelect, loadAccessContext } from "@/services/access";
import { getSettings } from "@/services/settings";

const unlockSchema = z.object({
  lessonId: z.string().min(1).max(40),
  password: z.string().min(1, "Введите пароль урока").max(128),
});

export async function unlockLessonAction(_: FormState, fd: FormData): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  const parsed = unlockSchema.safeParse({ lessonId: fd.get("lessonId"), password: fd.get("password") });
  if (!parsed.success) return { fieldErrors: { password: parsed.error.issues[0]?.message ?? "Ошибка" } };
  const { lessonId, password } = parsed.data;
  const meta = await getRequestMeta();

  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: { ...lessonAccessSelect, title: true },
  });
  if (!lesson) return { error: "Урок не найден" };

  const state = decideLessonAccess(lesson, await loadAccessContext(auth.user));
  // The password is only checked for users who are already entitled to the lesson.
  if (state.status === "available") return { ok: true };
  if (state.status !== "password" || !lesson.passwordHash) return { error: "У вас нет доступа к этому уроку" };

  const key = `lesson-pw:${auth.user.id}:${lessonId}`;
  const lock = await peekRateLimit(key);
  if (!lock.allowed) return { error: `Слишком много неверных попыток. Повторите через ${formatRetry(lock.retryAfterSec)}` };

  if (!(await verifyPassword(lesson.passwordHash, password))) {
    const settings = await getSettings();
    const rl = await hitRateLimit(key, {
      limit: settings.lessonPasswordAttempts,
      windowMs: settings.lessonLockMinutes * 60 * 1000,
    });
    await logActivity({
      type: rl.allowed ? "LESSON_PASSWORD_FAILED" : "LESSON_PASSWORD_LOCKED",
      level: rl.allowed ? "INFO" : "WARNING",
      actorId: auth.user.id,
      email: auth.user.email,
      lessonId,
      courseId: lesson.courseId,
      message: rl.allowed ? `Неверный пароль урока «${lesson.title}»` : `Ввод пароля урока «${lesson.title}» заблокирован`,
      request: meta,
    });
    return rl.allowed
      ? { fieldErrors: { password: `Неверный пароль. Осталось попыток: ${rl.remaining}` } }
      : { error: `Попытки исчерпаны. Ввод заблокирован на ${formatRetry(rl.retryAfterSec)}` };
  }

  await resetRateLimit(key);
  await db.lessonUnlock.upsert({
    where: { userId_lessonId: { userId: auth.user.id, lessonId } },
    create: { userId: auth.user.id, lessonId, passwordVersion: lesson.passwordVersion },
    update: { passwordVersion: lesson.passwordVersion, unlockedAt: new Date() },
  });
  await logActivity({
    type: "LESSON_UNLOCKED",
    actorId: auth.user.id,
    email: auth.user.email,
    lessonId,
    courseId: lesson.courseId,
    request: meta,
  });
  revalidatePath(`/dashboard/lessons/${lessonId}`);
  return { ok: true };
}

const purchaseSchema = z.object({
  courseId: z.string().min(1).max(40),
  note: z.string().trim().max(300).optional(),
});

/** Student says "I have paid": creates a PENDING enrollment which the owner confirms in /admin. */
export async function requestPurchaseAction(_: FormState, fd: FormData): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  const parsed = purchaseSchema.safeParse({ courseId: fd.get("courseId"), note: fd.get("note") || undefined });
  if (!parsed.success) return { error: "Некорректные данные" };

  const course = await db.course.findFirst({
    where: { id: parsed.data.courseId, isPublished: true },
    select: { id: true, title: true },
  });
  if (!course) return { error: "Курс не найден" };

  const existing = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: auth.user.id, courseId: course.id } },
  });
  if (existing?.status === "ACTIVE") return { ok: true, message: "Курс уже доступен" };
  if (existing?.status === "PENDING") return { ok: true, message: "Заявка уже отправлена и ожидает подтверждения" };
  if (existing?.status === "REVOKED") return { error: "Доступ к курсу был отозван. Свяжитесь с автором курса." };

  await db.enrollment.create({ data: { userId: auth.user.id, courseId: course.id, note: parsed.data.note } });
  await logActivity({
    type: "PURCHASE_REQUESTED",
    actorId: auth.user.id,
    email: auth.user.email,
    courseId: course.id,
    message: `Заявка на курс «${course.title}»`,
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/courses", "layout");
  return { ok: true, message: "Заявка отправлена. Доступ откроется после подтверждения оплаты автором." };
}
