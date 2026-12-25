import type { EnrollmentStatus, LessonAccessMode } from "@prisma/client";
import type { LessonAccessState } from "../types/access";

// Pure module (no server imports) so it can be unit-tested in isolation.

export type LessonForAccess = {
  id: string;
  courseId: string;
  isOpen: boolean;
  isFree: boolean;
  passwordHash: string | null;
  passwordVersion: number;
  course: { isPublished: boolean };
};

export type AccessContext = {
  isAdmin: boolean;
  verified: boolean;
  requireVerified: boolean;
  enrollments: Map<string, EnrollmentStatus>;
  rules: Map<string, LessonAccessMode>;
  unlocks: Map<string, number>;
};

/**
 * Pure decision function — the single source of truth for "can this user watch this lesson".
 * Order matters: owner closure > personal DENY > entitlement > email verification > lesson password.
 */
export function decideLessonAccess(lesson: LessonForAccess, ctx: AccessContext): LessonAccessState {
  if (ctx.isAdmin) return { status: "available" };
  if (!lesson.isOpen || !lesson.course.isPublished) return { status: "closed" };

  const rule = ctx.rules.get(lesson.id);
  if (rule === "DENY") return { status: "locked", reason: "denied" };

  const enrollment = ctx.enrollments.get(lesson.courseId);
  const entitled = rule === "ALLOW" || lesson.isFree || enrollment === "ACTIVE";
  if (!entitled) {
    if (enrollment === "PENDING") return { status: "locked", reason: "pending" };
    if (enrollment === "REVOKED") return { status: "locked", reason: "revoked" };
    return { status: "locked", reason: "not_enrolled" };
  }

  if (ctx.requireVerified && !ctx.verified) return { status: "locked", reason: "unverified" };

  if (lesson.passwordHash && ctx.unlocks.get(lesson.id) !== lesson.passwordVersion) {
    return { status: "password" };
  }
  return { status: "available" };
}
