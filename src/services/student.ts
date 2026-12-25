import "server-only";
import type { EnrollmentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { LessonAccessState } from "@/types/access";
import { decideLessonAccess, lessonAccessSelect, loadAccessContext } from "@/services/access";

export type LessonCardData = {
  id: string;
  position: number;
  title: string;
  description: string;
  durationSec: number;
  coverKey: string | null;
  isFree: boolean;
  hasVideo: boolean;
  access: LessonAccessState;
  progress: { positionSec: number; completed: boolean } | null;
};

export type CourseWithLessons = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  coverKey: string | null;
  priceCents: number;
  currency: string;
  enrollment: EnrollmentStatus | null;
  lessons: LessonCardData[];
  stats: { total: number; available: number; completed: number; percent: number };
};

/** All published courses with per-lesson access state and progress for the given user. */
export async function getCoursesForUser(user: SessionUser, where: { slug?: string } = {}): Promise<CourseWithLessons[]> {
  const [ctx, courses, progress] = await Promise.all([
    loadAccessContext(user),
    db.course.findMany({
      where: { isPublished: true, ...where },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        description: true,
        coverKey: true,
        priceCents: true,
        currency: true,
        lessons: {
          orderBy: { position: "asc" },
          select: { ...lessonAccessSelect, position: true, title: true, description: true, durationSec: true, coverKey: true, videoKey: true },
        },
      },
    }),
    db.lessonProgress.findMany({ where: { userId: user.id }, select: { lessonId: true, positionSec: true, completed: true } }),
  ]);
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

  return courses.map((c) => {
    const lessons: LessonCardData[] = c.lessons.map((l) => {
      const p = progressMap.get(l.id);
      return {
        id: l.id,
        position: l.position,
        title: l.title,
        description: l.description,
        durationSec: l.durationSec,
        coverKey: l.coverKey,
        isFree: l.isFree,
        hasVideo: Boolean(l.videoKey),
        access: decideLessonAccess(l, ctx),
        progress: p ? { positionSec: p.positionSec, completed: p.completed } : null,
      };
    });
    const available = lessons.filter((l) => l.access.status === "available" || l.access.status === "password").length;
    const completed = lessons.filter((l) => l.progress?.completed).length;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      coverKey: c.coverKey,
      priceCents: c.priceCents,
      currency: c.currency,
      enrollment: ctx.enrollments.get(c.id) ?? null,
      lessons,
      stats: {
        total: lessons.length,
        available,
        completed,
        percent: lessons.length ? Math.round((completed / lessons.length) * 100) : 0,
      },
    };
  });
}

/** Recently watched lessons the user still has access to. */
export async function getRecentLessons(user: SessionUser, take = 4) {
  const rows = await db.lessonProgress.findMany({
    where: { userId: user.id },
    orderBy: { lastViewedAt: "desc" },
    take,
    select: {
      positionSec: true,
      completed: true,
      lastViewedAt: true,
      lesson: { select: { id: true, title: true, durationSec: true, position: true, coverKey: true, course: { select: { title: true } } } },
    },
  });
  return rows.map((r) => ({ ...r.lesson, courseTitle: r.lesson.course.title, positionSec: r.positionSec, completed: r.completed, lastViewedAt: r.lastViewedAt }));
}
