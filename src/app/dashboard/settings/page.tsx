import type { Metadata } from "next";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { formatDate } from "@/lib/media";
import { describeUserAgent } from "@/lib/user-agent";
import { logoutAction } from "@/actions/auth";
import { PageHeader } from "@/components/dashboard/app-shell";
import { PasswordForm, ProfileForm, RevokeSessionsForm } from "@/components/dashboard/settings-forms";
import { Badge, GlassCard } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Настройки" };

export default async function SettingsPage() {
  const { user, session } = await requireUser();
  const sessions = await db.session.findMany({
    where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true, userAgent: true, ip: true, lastSeenAt: true, createdAt: true },
  });

  return (
    <>
      <PageHeader title="Настройки" subtitle="Профиль, безопасность и активные устройства" />
      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-lg font-light">Профиль</h2>
          <ProfileForm firstName={user.firstName} lastName={user.lastName} email={user.email} />
        </GlassCard>
        <GlassCard className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-lg font-light">Смена пароля</h2>
          <PasswordForm />
        </GlassCard>
      </div>

      <GlassCard className="mt-5 p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-light">Активные сессии</h2>
          {sessions.length > 1 && <RevokeSessionsForm />}
        </div>
        <ul className="divide-y divide-ivory/10">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-4 py-4">
              <MonitorSmartphone className="size-5 shrink-0 text-ivory/50" strokeWidth={1.3} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">{describeUserAgent(s.userAgent)}</p>
                <p className="text-xs text-ivory/45">
                  {s.ip ?? "IP скрыт"} · активность {formatDate(s.lastSeenAt, true)}
                </p>
              </div>
              {s.id === session.id && <Badge tone="success">Это устройство</Badge>}
            </li>
          ))}
        </ul>
      </GlassCard>

      <form action={logoutAction} className="mt-8">
        <button type="submit" className={buttonClass("danger", "md")}>
          <LogOut className="size-4" strokeWidth={1.5} /> Выйти из аккаунта
        </button>
      </form>
    </>
  );
}
