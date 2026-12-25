import "server-only";
import { redirect } from "next/navigation";
import { getAuth, type AuthContext } from "@/lib/auth/session";

/** For pages: redirects to /login when not authenticated. */
export async function requireUser(): Promise<AuthContext> {
  const auth = await getAuth();
  if (!auth) redirect("/login");
  return auth;
}

/** For pages: role is checked on the server against the database session, never trusted from the client. */
export async function requireAdmin(): Promise<AuthContext> {
  const auth = await getAuth();
  if (!auth) redirect("/login");
  if (auth.user.role !== "ADMIN") redirect("/dashboard");
  return auth;
}

export class AuthError extends Error {
  constructor(public readonly code: "UNAUTHENTICATED" | "FORBIDDEN") {
    super(code);
  }
}

/** For Server Actions / Route Handlers: throws instead of redirecting. */
export async function assertUser(): Promise<AuthContext> {
  const auth = await getAuth();
  if (!auth) throw new AuthError("UNAUTHENTICATED");
  return auth;
}

export async function assertAdmin(): Promise<AuthContext> {
  const auth = await assertUser();
  if (auth.user.role !== "ADMIN") throw new AuthError("FORBIDDEN");
  return auth;
}

/** Auth pages (login/register) send already logged-in users to their cabinet. */
export async function redirectIfAuthenticated(): Promise<void> {
  const auth = await getAuth();
  if (auth) redirect(auth.user.role === "ADMIN" ? "/admin" : "/dashboard");
}
