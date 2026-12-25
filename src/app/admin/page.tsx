import Link from "next/link";
import { AlertTriangle, BookOpen, ClipboardCheck, Film, UserCheck, UserX, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/media";
import { PageHeader } from "@/components/dashboard/app-shell";
import { StatCard } from "@/components/admin/stat-card";
import { LogList } from "@/components/admin/log-list";
import { GlassCard } from "@/components/ui/card";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000);

export default async function AdminHome() {
  const dayAgo = hoursAgo(24);
  const [users, activeStudents, blocked, courses, lessons, pending, suspicious, recentUsers, recentLogs] = await Promise.all([
    db.user.count({ where: { role: "USER" } }),
    db.user.count({ where: { role: "USER", status: "ACTIVE", enrollments: { some: { status: "ACTIVE" } } } }),
    db.user.count({ where: { status: "BLOCKED" } }),
    db.course.count(),
    db.lesson.count(),
    db.enrollment.count({ where: { status: "PENDING" } }),
    db.activityLog.count({ where: { level: { in: ["WARNING", "CRITICAL"] }, createdAt: { gte: dayAgo } } }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, firstName: true, lastName: true, email: true, createdAt: true } }),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { email: true } } } }),
  ]);
  const i = "size-4";

  return (
    <>
      <PageHeader title="Обзор" subtitle="Состояние платформы" />

      {pending > 0 && (
        <Link href="/admin/requests" className="glass mb-5 flex items-center justify-between rounded-glass border-warning/30 p-5 transition hover:border-warning/60">
          <span className="flex items-center gap-3 text-sm">
            <ClipboardCheck className="size-5 text-warning" strokeWidth={1.5} /> Новых заявок на покупку: {pending}
          </span>
          <span className="text-xs text-ivory/50">Открыть →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Пользователи" value={users} icon={<Users className={i} />} href="/admin/users" />
        <StatCard label="Активные ученики" value={activeStudents} icon={<UserCheck className={i} />} href="/admin/users?filter=students" />
        <StatCard label="Заблокированы" value={blocked} icon={<UserX className={i} />} href="/admin/users?filter=blocked" />
        <StatCard label="Курсы" value={courses} icon={<BookOpen className={i} />} href="/admin/courses" />
        <StatCard label="Уроки" value={lessons} icon={<Film className={i} />} href="/admin/courses" />
        <StatCard label="Тревоги за 24ч" value={suspicious} icon={<AlertTriangle className={i} />} href="/admin/logs?group=suspicious" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.6fr] [&>*]:min-w-0">
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-light">Последние регистрации</h2>
            <Link href="/admin/users" className="text-xs text-ivory/50 hover:text-ivory">Все →</Link>
          </div>
          <ul className="divide-y divide-ivory/[0.07]">
            {recentUsers.map((u) => (
              <li key={u.id}>
                <Link href={`/admin/users/${u.id}`} className="flex items-center justify-between gap-4 py-3 transition hover:text-ivory">
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{u.firstName} {u.lastName}</span>
                    <span className="block truncate text-xs text-ivory/45">{u.email}</span>
                  </span>
                  <span className="shrink-0 text-xs text-ivory/40">{formatDate(u.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-light">Последние действия</h2>
            <Link href="/admin/logs" className="text-xs text-ivory/50 hover:text-ivory">Журнал →</Link>
          </div>
          <LogList rows={recentLogs} compact />
        </GlassCard>
      </div>
    </>
  );
}
