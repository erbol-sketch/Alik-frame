"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { revokeUserSessions } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { blockSchema, idSchema } from "@/lib/validation/admin";
import type { FormState } from "@/lib/validation/form";
import { withAdmin } from "./_shared";

async function loadTarget(userId: string, actorId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true, status: true } });
  if (!user) return { error: "Пользователь не найден" as const };
  if (user.id === actorId) return { error: "Нельзя применить это действие к своему аккаунту" as const };
  if (user.role === "ADMIN") return { error: "Действие недоступно для администраторов" as const };
  return { user };
}

const refresh = (userId: string) => {
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin");
};

export async function blockUserAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const userId = idSchema.parse(fd.get("userId"));
    const { reason } = blockSchema.parse({ reason: fd.get("reason") ?? undefined });
    const t = await loadTarget(userId, auth.user.id);
    if ("error" in t) return { error: t.error };

    await db.user.update({ where: { id: userId }, data: { status: "BLOCKED", blockedReason: reason, blockedAt: new Date() } });
    const sessions = await revokeUserSessions(userId);
    await logActivity({
      type: "USER_BLOCKED",
      level: "WARNING",
      actorId: auth.user.id,
      targetUserId: userId,
      email: t.user.email,
      message: `${reason ? `Причина: ${reason}. ` : ""}Отозвано сессий: ${sessions}`,
    });
    refresh(userId);
    return { ok: true, message: "Пользователь заблокирован, все сессии завершены" };
  });
}

export async function unblockUserAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const userId = idSchema.parse(fd.get("userId"));
    const t = await loadTarget(userId, auth.user.id);
    if ("error" in t) return { error: t.error };
    await db.user.update({ where: { id: userId }, data: { status: "ACTIVE", blockedReason: null, blockedAt: null } });
    await logActivity({ type: "USER_UNBLOCKED", actorId: auth.user.id, targetUserId: userId, email: t.user.email });
    refresh(userId);
    return { ok: true, message: "Пользователь разблокирован" };
  });
}

export async function deleteUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const result = await withAdmin(async (auth) => {
    const userId = idSchema.parse(fd.get("userId"));
    const t = await loadTarget(userId, auth.user.id);
    if ("error" in t) return { error: t.error };
    await db.user.delete({ where: { id: userId } });
    await logActivity({ type: "USER_DELETED", level: "WARNING", actorId: auth.user.id, email: t.user.email, message: `Аккаунт ${t.user.email} удалён` });
    revalidatePath("/admin/users");
    return { ok: true };
  });
  if (result.ok) redirect("/admin/users");
  return result;
}

export async function revokeSessionsAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const userId = idSchema.parse(fd.get("userId"));
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) return { error: "Пользователь не найден" };
    const count = await revokeUserSessions(userId, userId === auth.user.id ? auth.session.id : undefined);
    await logActivity({ type: "SESSION_REVOKED", actorId: auth.user.id, targetUserId: userId, email: user.email, message: `Администратор завершил сессии (${count})` });
    refresh(userId);
    return { ok: true, message: `Завершено сессий: ${count}` };
  });
}

export async function verifyEmailManuallyAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const userId = idSchema.parse(fd.get("userId"));
    const user = await db.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() }, select: { email: true } });
    await logActivity({ type: "EMAIL_VERIFIED", actorId: auth.user.id, targetUserId: userId, email: user.email, message: "Email подтверждён администратором вручную" });
    refresh(userId);
    return { ok: true, message: "Email отмечен как подтверждённый" };
  });
}

const maxSessionsSchema = z.object({
  userId: idSchema,
  maxSessions: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(20).nullable()),
});

export async function setUserMaxSessionsAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const parsed = maxSessionsSchema.safeParse({ userId: fd.get("userId"), maxSessions: fd.get("maxSessions") });
    if (!parsed.success) return { error: "Лимит должен быть от 1 до 20 или пустым" };
    const user = await db.user.update({ where: { id: parsed.data.userId }, data: { maxSessions: parsed.data.maxSessions }, select: { email: true } });
    await logActivity({ type: "SETTINGS_UPDATED", actorId: auth.user.id, targetUserId: parsed.data.userId, email: user.email, message: `Персональный лимит сессий: ${parsed.data.maxSessions ?? "по умолчанию"}` });
    refresh(parsed.data.userId);
    return { ok: true, message: "Лимит сохранён" };
  });
}

// ─── Course access ────────────────────────────────────────────

const enrollmentSchema = z.object({
  userId: idSchema,
  courseId: idSchema,
  op: z.enum(["grant", "revoke"]),
});

/** Grant = confirm purchase / give access. Revoke = take access away (also cancels a pending request). */
export async function setEnrollmentAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const parsed = enrollmentSchema.safeParse({ userId: fd.get("userId"), courseId: fd.get("courseId"), op: fd.get("op") });
    if (!parsed.success) return { error: "Некорректный запрос" };
    const { userId, courseId, op } = parsed.data;

    const [user, course, existing] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { email: true } }),
      db.course.findUnique({ where: { id: courseId }, select: { title: true } }),
      db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } }),
    ]);
    if (!user || !course) return { error: "Пользователь или курс не найден" };

    if (op === "grant") {
      const now = new Date();
      await db.enrollment.upsert({
        where: { userId_courseId: { userId, courseId } },
        create: { userId, courseId, status: "ACTIVE", confirmedAt: now, confirmedById: auth.user.id },
        update: { status: "ACTIVE", confirmedAt: now, confirmedById: auth.user.id, revokedAt: null },
      });
      await logActivity({
        type: existing?.status === "PENDING" ? "PURCHASE_CONFIRMED" : "ACCESS_GRANTED",
        actorId: auth.user.id,
        targetUserId: userId,
        email: user.email,
        courseId,
        message: `${existing?.status === "PENDING" ? "Покупка подтверждена" : "Выдан доступ"}: «${course.title}»`,
      });
    } else {
      if (!existing) return { error: "У пользователя нет доступа к этому курсу" };
      await db.enrollment.update({ where: { id: existing.id }, data: { status: "REVOKED", revokedAt: new Date() } });
      await logActivity({
        type: "ACCESS_REVOKED",
        level: "WARNING",
        actorId: auth.user.id,
        targetUserId: userId,
        email: user.email,
        courseId,
        message: `Доступ отозван: «${course.title}»`,
      });
    }
    refresh(userId);
    revalidatePath("/admin/requests");
    revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: op === "grant" ? "Доступ выдан" : "Доступ отозван" };
  });
}

const enrollByEmailSchema = z.object({ courseId: idSchema, email: z.string().trim().toLowerCase().email("Введите email") });

export async function enrollByEmailAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async () => {
    const parsed = enrollByEmailSchema.safeParse({ courseId: fd.get("courseId"), email: fd.get("email") });
    if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0]?.message ?? "Ошибка" } };
    const user = await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (!user) return { fieldErrors: { email: "Пользователь с таким email не зарегистрирован" } };
    const inner = new FormData();
    inner.set("userId", user.id);
    inner.set("courseId", parsed.data.courseId);
    inner.set("op", "grant");
    return setEnrollmentAction({}, inner);
  });
}

// ─── Per-lesson rules ─────────────────────────────────────────

const ruleSchema = z.object({ userId: idSchema, lessonId: idSchema, mode: z.enum(["ALLOW", "DENY", "NONE"]) });

export async function setLessonRuleAction(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const parsed = ruleSchema.safeParse({ userId: fd.get("userId"), lessonId: fd.get("lessonId"), mode: fd.get("mode") });
    if (!parsed.success) return { error: "Некорректный запрос" };
    const { userId, lessonId, mode } = parsed.data;
    const [user, lesson] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { email: true } }),
      db.lesson.findUnique({ where: { id: lessonId }, select: { title: true, courseId: true } }),
    ]);
    if (!user || !lesson) return { error: "Не найдено" };

    if (mode === "NONE") {
      await db.lessonAccess.deleteMany({ where: { userId, lessonId } });
    } else {
      await db.lessonAccess.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: { userId, lessonId, mode },
        update: { mode },
      });
    }
    await logActivity({
      type: mode === "NONE" ? "LESSON_ACCESS_RULE_REMOVED" : "LESSON_ACCESS_RULE_SET",
      actorId: auth.user.id,
      targetUserId: userId,
      email: user.email,
      lessonId,
      courseId: lesson.courseId,
      message: `«${lesson.title}»: ${mode === "ALLOW" ? "открыт индивидуально" : mode === "DENY" ? "закрыт индивидуально" : "правило снято"}`,
    });
    refresh(userId);
    return { ok: true, message: "Правило доступа обновлено" };
  });
}
