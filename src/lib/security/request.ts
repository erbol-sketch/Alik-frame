import "server-only";
import { headers } from "next/headers";

export type RequestMeta = { ip: string | null; userAgent: string | null };

function pickIp(h: Headers): string | null {
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 64);
  return h.get("x-real-ip")?.slice(0, 64) ?? null;
}

/** IP and User-Agent of the current request (Server Components / Actions). */
export async function getRequestMeta(): Promise<RequestMeta> {
  const h = await headers();
  return { ip: pickIp(h), userAgent: h.get("user-agent")?.slice(0, 300) ?? null };
}

export function getRequestMetaFrom(req: Request): RequestMeta {
  return { ip: pickIp(req.headers), userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null };
}

/**
 * CSRF protection for Route Handlers that change state.
 * Server Actions already compare Origin and Host inside Next.js.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
