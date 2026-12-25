export type LockReason = "not_enrolled" | "pending" | "revoked" | "denied" | "unverified";

/**
 * available — can watch right now
 * password  — entitled, but must enter the lesson password
 * locked    — not entitled (see reason)
 * closed    — lesson/course closed by the owner
 */
export type LessonAccessState =
  | { status: "available" }
  | { status: "password" }
  | { status: "locked"; reason: LockReason }
  | { status: "closed" };
