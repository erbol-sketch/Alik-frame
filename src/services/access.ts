import "server-only";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { LessonAccessState } from "@/types/access";
import { getSettings } from "@/services/settings";
import { decideLessonAccess, type AccessContext } from "@/services/access-policy";

export { decideLessonAccess, type AccessContext } from "@/services/access-policy";

/** Loads everything needed to evaluate access for one user in three queries. */
export async function loadAccessContext(user: SessionUser): Promise<AccessContext> {
  const [settings, enrollments, rules, unlocks] = await Promise.all([
    getSettings(),
    db.enrollment.findMany({ where: { userId: user.id }, select: { courseId: true, status: true } }),
    db.lessonAccess.findMany({ where: { userId: user.id }, select: { lessonId: true, mode: true } }),
    db.lessonUnlock.findMany({ where: { userId: user.id }, select: { lessonId: true, passwordVersion: true } }),
  ]);
  return {
    isAdmin: user.role === "ADMIN",
    verified: Boolean(user.emailVerifiedAt),
    requireVerified: settings.requireEmailVerified,
    enrollments: new Map(enrollments.map((e) => [e.courseId, e.status])),
    rules: new Map(rules.map((r) => [r.lessonId, r.mode])),
    unlocks: new Map(unlocks.map((u) => [u.lessonId, u.passwordVersion])),
  };
}

export const lessonAccessSelect = {
  id: true,
  courseId: true,
  isOpen: true,
  isFree: true,
  passwordHash: true,
  passwordVersion: true,
  course: { select: { isPublished: true } },
} as const;

/** Fresh server-side check for a single lesson. Used by every video request. */
export async function getLessonAccess(user: SessionUser, lessonId: string): Promise<LessonAccessState | null> {
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: lessonAccessSelect });
  if (!lesson) return null;
  const ctx = await loadAccessContext(user);
  return decideLessonAccess(lesson, ctx);
}
