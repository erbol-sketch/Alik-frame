import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate only: sends visitors without a session cookie to /login.
 * The real authentication and role checks happen on the server in layouts, actions and route handlers
 * (the cookie here is not validated — that requires the database).
 */
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-af_session" : "af_session";

export function proxy(req: NextRequest) {
  if (!req.cookies.has(COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // API routes are excluded on purpose: they authenticate themselves and video uploads must not be buffered.
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
