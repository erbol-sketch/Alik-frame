import "server-only";
import { db } from "@/lib/db";
import { consumeAuthToken } from "@/lib/auth/tokens";
import { logActivity } from "@/lib/activity";

/** Consumes an EMAIL_VERIFY token. Used by the /verify-email page. */
export async function verifyEmailToken(token: string): Promise<boolean> {
  const userId = await consumeAuthToken(token, "EMAIL_VERIFY");
  if (!userId) return false;
  const user = await db.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: new Date() },
    select: { email: true },
  });
  await logActivity({ type: "EMAIL_VERIFIED", actorId: userId, email: user.email });
  return true;
}
