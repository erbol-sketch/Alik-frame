/**
 * Promotes an existing account to ADMIN. Roles can only be changed from the server console —
 * there is deliberately no HTTP endpoint for it.
 *
 * Usage:  npm run make-admin -- owner@example.com
 */
import prismaPkg from "@prisma/client";

const { PrismaClient } = prismaPkg;
const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

const db = new PrismaClient();
try {
  const user = await db.user.update({ where: { email }, data: { role: "ADMIN", emailVerifiedAt: new Date() } }).catch(() => null);
  if (!user) {
    console.error(`User ${email} not found. Register on the site first, then run this command.`);
    process.exitCode = 1;
  } else {
    await db.activityLog.create({ data: { type: "SETTINGS_UPDATED", level: "WARNING", targetUserId: user.id, email, message: "Роль ADMIN выдана через консоль сервера" } });
    console.log(`✓ ${email} is now ADMIN`);
  }
} finally {
  await db.$disconnect();
}
