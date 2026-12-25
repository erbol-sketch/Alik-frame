import { test } from "node:test";
import assert from "node:assert/strict";
import { decideLessonAccess, type AccessContext, type LessonForAccess } from "../src/services/access-policy.ts";

const lesson = (over: Partial<LessonForAccess> = {}): LessonForAccess => ({
  id: "l1",
  courseId: "c1",
  isOpen: true,
  isFree: false,
  passwordHash: "$argon2id$hash",
  passwordVersion: 2,
  course: { isPublished: true },
  ...over,
});

const ctx = (over: Partial<AccessContext> = {}): AccessContext => ({
  isAdmin: false,
  verified: true,
  requireVerified: true,
  enrollments: new Map(),
  rules: new Map(),
  unlocks: new Map(),
  ...over,
});

test("new user without purchase is locked", () => {
  assert.deepEqual(decideLessonAccess(lesson(), ctx()), { status: "locked", reason: "not_enrolled" });
});

test("pending purchase is still locked", () => {
  assert.deepEqual(decideLessonAccess(lesson(), ctx({ enrollments: new Map([["c1", "PENDING"]]) })), { status: "locked", reason: "pending" });
});

test("revoked access is locked", () => {
  assert.deepEqual(decideLessonAccess(lesson(), ctx({ enrollments: new Map([["c1", "REVOKED"]]) })), { status: "locked", reason: "revoked" });
});

test("confirmed purchase requires the lesson password", () => {
  assert.deepEqual(decideLessonAccess(lesson(), ctx({ enrollments: new Map([["c1", "ACTIVE"]]) })), { status: "password" });
});

test("correct unlock for the current password version opens the lesson", () => {
  const c = ctx({ enrollments: new Map([["c1", "ACTIVE"]]), unlocks: new Map([["l1", 2]]) });
  assert.deepEqual(decideLessonAccess(lesson(), c), { status: "available" });
});

test("changing the password (version bump) invalidates old unlocks", () => {
  const c = ctx({ enrollments: new Map([["c1", "ACTIVE"]]), unlocks: new Map([["l1", 1]]) });
  assert.deepEqual(decideLessonAccess(lesson(), c), { status: "password" });
});

test("lesson without password opens right after purchase", () => {
  assert.deepEqual(decideLessonAccess(lesson({ passwordHash: null }), ctx({ enrollments: new Map([["c1", "ACTIVE"]]) })), { status: "available" });
});

test("closed lesson is closed even for buyers", () => {
  const c = ctx({ enrollments: new Map([["c1", "ACTIVE"]]), unlocks: new Map([["l1", 2]]) });
  assert.deepEqual(decideLessonAccess(lesson({ isOpen: false }), c), { status: "closed" });
});

test("unpublished course is closed", () => {
  assert.deepEqual(decideLessonAccess(lesson({ course: { isPublished: false } }), ctx({ enrollments: new Map([["c1", "ACTIVE"]]) })), { status: "closed" });
});

test("personal DENY beats a purchase", () => {
  const c = ctx({ enrollments: new Map([["c1", "ACTIVE"]]), rules: new Map([["l1", "DENY"]]), unlocks: new Map([["l1", 2]]) });
  assert.deepEqual(decideLessonAccess(lesson(), c), { status: "locked", reason: "denied" });
});

test("personal ALLOW grants entitlement without purchase, password still required", () => {
  assert.deepEqual(decideLessonAccess(lesson(), ctx({ rules: new Map([["l1", "ALLOW"]]) })), { status: "password" });
});

test("unverified email blocks entitled users when required", () => {
  const c = ctx({ verified: false, enrollments: new Map([["c1", "ACTIVE"]]) });
  assert.deepEqual(decideLessonAccess(lesson(), c), { status: "locked", reason: "unverified" });
  assert.deepEqual(decideLessonAccess(lesson({ passwordHash: null }), { ...c, requireVerified: false }), { status: "available" });
});

test("free lesson needs no purchase", () => {
  assert.deepEqual(decideLessonAccess(lesson({ isFree: true, passwordHash: null }), ctx()), { status: "available" });
});

test("admin can preview everything", () => {
  assert.deepEqual(decideLessonAccess(lesson({ isOpen: false }), ctx({ isAdmin: true })), { status: "available" });
});
