import { createHmac, timingSafeEqual } from "node:crypto";

// Pure module (no server-only / env) so it can be unit-tested.

export type PlaybackClaims = {
  /** lesson id */
  l: string;
  /** user id */
  u: string;
  /** session id — the link only works together with the same login session cookie */
  s: string;
  /** expiry, unix seconds */
  e: number;
};

const sign = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("base64url");

export function signPlaybackToken(claims: PlaybackClaims, secret: string): string {
  const data = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${data}.${sign(secret, data)}`;
}

export type VerifyResult =
  | { ok: true; claims: PlaybackClaims }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

export function verifyPlaybackToken(token: string, secret: string, nowSec = Math.floor(Date.now() / 1000)): VerifyResult {
  if (typeof token !== "string" || token.length > 1024) return { ok: false, reason: "malformed" };
  const [data, sig] = token.split(".");
  if (!data || !sig) return { ok: false, reason: "malformed" };

  const expected = Buffer.from(sign(secret, data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "bad_signature" };
  }

  let claims: PlaybackClaims;
  try {
    claims = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!claims || typeof claims.l !== "string" || typeof claims.u !== "string" || typeof claims.s !== "string" || typeof claims.e !== "number") {
    return { ok: false, reason: "malformed" };
  }
  if (claims.e < nowSec) return { ok: false, reason: "expired" };
  return { ok: true, claims };
}

/** Parses an HTTP Range header ("bytes=start-end"). Returns null if absent/invalid. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null | "unsatisfiable" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return "unsatisfiable";
  let start: number;
  let end: number;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start > end || start >= size) return "unsatisfiable";
  return { start, end };
}
