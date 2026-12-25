import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRange, signPlaybackToken, verifyPlaybackToken } from "../src/lib/video/token-core.ts";

const SECRET = "x".repeat(48);
const claims = { l: "lesson", u: "user", s: "session", e: 2_000_000_000 };

test("valid token round-trips", () => {
  const t = signPlaybackToken(claims, SECRET);
  assert.deepEqual(verifyPlaybackToken(t, SECRET, 1_000), { ok: true, claims });
});

test("expired token is rejected", () => {
  const t = signPlaybackToken({ ...claims, e: 100 }, SECRET);
  assert.deepEqual(verifyPlaybackToken(t, SECRET, 200), { ok: false, reason: "expired" });
});

test("tampered payload is rejected", () => {
  const t = signPlaybackToken(claims, SECRET);
  const [, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ ...claims, u: "attacker" })).toString("base64url");
  assert.deepEqual(verifyPlaybackToken(`${forged}.${sig}`, SECRET, 1_000), { ok: false, reason: "bad_signature" });
});

test("token signed with another secret is rejected", () => {
  const t = signPlaybackToken(claims, "y".repeat(48));
  assert.equal(verifyPlaybackToken(t, SECRET, 1_000).ok, false);
});

test("garbage is malformed", () => {
  assert.deepEqual(verifyPlaybackToken("abc", SECRET), { ok: false, reason: "malformed" });
});

test("range parsing", () => {
  assert.deepEqual(parseRange("bytes=0-", 1000), { start: 0, end: 999 });
  assert.deepEqual(parseRange("bytes=100-199", 1000), { start: 100, end: 199 });
  assert.deepEqual(parseRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=900-5000", 1000), { start: 900, end: 999 });
  assert.equal(parseRange("bytes=2000-", 1000), "unsatisfiable");
  assert.equal(parseRange("items=0-1", 1000), "unsatisfiable");
  assert.equal(parseRange(null, 1000), null);
});
