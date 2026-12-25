import Link from "next/link";
import type { LogLevel, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { LOG_GROUPS } from "@/lib/activity-labels";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/dashboard/app-shell";
import { LogList } from "@/components/admin/log-list";
import { GlassCard } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Журнал активности" };

const PAGE = 50;
const LEVELS: LogLevel[] = ["INFO", "WARNING", "CRITICAL"];
type Search = { group?: string; level?: string; email?: string; page?: string };

export default async function LogsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const group = sp.group && sp.group in LOG_GROUPS ? sp.group : "";
  const level = LEVELS.includes(sp.level as LogLevel) ? (sp.level as LogLevel) : undefined;
  const email = (sp.email ?? "").trim().toLowerCase().slice(0, 254);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ActivityLogWhereInput = {
    ...(group ? { type: { in: LOG_GROUPS[group]!.types } } : {}),
    ...(level ? { level } : {}),
    ...(email ? { OR: [{ email: { contains: email } }, { actor: { email: { contains: email } } }, { targetUser: { email: { contains: email } } }] } : {}),
  };

  const [total, rows] = await Promise.all([
    db.activityLog.count({ where }),
    db.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { actor: { select: { email: true } } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (patch: Partial<Search>) => {
    const p = new URLSearchParams();
    const merged = { group, level: level ?? "", email, page: "1", ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/admin/logs?${p.toString()}`;
  };

  const chip = (active: boolean) =>
    cn("whitespace-nowrap rounded-full border px-4 py-1.5 text-xs transition", active ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/60 hover:border-ivory/40");

  return (
    <>
      <PageHeader title="Журнал активности" subtitle={`Записей: ${total}`} />

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        <Link href={href({ group: "" })} className={chip(!group)}>Все события</Link>
        {Object.entries(LOG_GROUPS).map(([key, g]) => (
          <Link key={key} href={href({ group: key })} className={chip(group === key)}>{g.label}</Link>
        ))}
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <Link href={href({ level: "" })} className={chip(!level)}>Любой уровень</Link>
          <Link href={href({ level: "WARNING" })} className={chip(level === "WARNING")}>Warning</Link>
          <Link href={href({ level: "CRITICAL" })} className={chip(level === "CRITICAL")}>Critical</Link>
        </div>
        <form className="flex flex-1 gap-2 sm:justify-end">
          {group && <input type="hidden" name="group" value={group} />}
          {level && <input type="hidden" name="level" value={level} />}
          <input name="email" defaultValue={email} placeholder="Фильтр по email" className="h-9 w-full rounded-full border border-ivory/15 bg-transparent px-4 text-xs placeholder:text-ivory/35 sm:w-64" />
          <button type="submit" className={buttonClass("outline", "sm")}>Найти</button>
        </form>
      </div>

      <GlassCard className="px-6 py-2">
        <LogList rows={rows} />
      </GlassCard>

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Страницы">
          {page > 1 && <Link href={href({ page: String(page - 1) })} className={buttonClass("outline", "sm")}>← Новее</Link>}
          <span className="px-3 text-sm text-ivory/50">{page} / {pages}</span>
          {page < pages && <Link href={href({ page: String(page + 1) })} className={buttonClass("outline", "sm")}>Старше →</Link>}
        </nav>
      )}
    </>
  );
}
