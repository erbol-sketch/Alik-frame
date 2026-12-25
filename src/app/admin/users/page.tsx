import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/media";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/dashboard/app-shell";
import { Badge } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Пользователи" };

const PAGE_SIZE = 25;
const FILTERS = {
  all: { label: "Все", where: {} },
  students: { label: "С доступом", where: { enrollments: { some: { status: "ACTIVE" } } } },
  pending: { label: "Ждут подтверждения", where: { enrollments: { some: { status: "PENDING" } } } },
  blocked: { label: "Заблокированы", where: { status: "BLOCKED" } },
  admins: { label: "Администраторы", where: { role: "ADMIN" } },
} satisfies Record<string, { label: string; where: Prisma.UserWhereInput }>;

type Search = { q?: string; filter?: string; page?: string };

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const filterKey = (sp.filter && sp.filter in FILTERS ? sp.filter : "all") as keyof typeof FILTERS;
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.UserWhereInput = {
    ...FILTERS[filterKey].where,
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        lastActiveAt: true,
        emailVerifiedAt: true,
        enrollments: { select: { status: true, course: { select: { title: true } } } },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (patch: Partial<Search>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), filter: filterKey, ...patch } as Record<string, string>);
    return `/admin/users?${p.toString()}`;
  };

  return (
    <>
      <PageHeader title="Пользователи" subtitle={`Найдено: ${total}`} />

      <form className="glass mb-4 flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5" role="search">
        <Search className="size-4 text-ivory/40" strokeWidth={1.5} />
        <input name="q" defaultValue={q} placeholder="Поиск по имени или email" className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-ivory/35" />
        <input type="hidden" name="filter" value={filterKey} />
        <button type="submit" className={buttonClass("primary", "sm")}>Найти</button>
      </form>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {Object.entries(FILTERS).map(([key, f]) => (
          <Link
            key={key}
            href={qs({ filter: key, page: "1" })}
            className={cn("whitespace-nowrap rounded-full border px-4 py-1.5 text-xs transition", key === filterKey ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/60 hover:border-ivory/40")}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="glass overflow-hidden rounded-glass">
        <div className="hidden grid-cols-[1.6fr_1fr_1.2fr_0.8fr_0.8fr] gap-4 border-b border-ivory/10 px-6 py-3 text-[11px] uppercase tracking-[0.15em] text-ivory/40 lg:grid">
          <span>Пользователь</span>
          <span>Статус</span>
          <span>Доступ к курсам</span>
          <span>Регистрация</span>
          <span>Активность</span>
        </div>
        <ul className="divide-y divide-ivory/[0.07]">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`} className="grid gap-2 px-6 py-4 transition hover:bg-ivory/[0.03] lg:grid-cols-[1.6fr_1fr_1.2fr_0.8fr_0.8fr] lg:items-center lg:gap-4">
                <span className="min-w-0">
                  <span className="block truncate text-sm">{u.firstName} {u.lastName}</span>
                  <span className="block truncate text-xs text-ivory/45">{u.email}</span>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {u.status === "BLOCKED" ? <Badge tone="danger">Заблокирован</Badge> : <Badge tone="success">Активен</Badge>}
                  {u.role === "ADMIN" && <Badge tone="solid">Admin</Badge>}
                  {!u.emailVerifiedAt && <Badge tone="warning">Email</Badge>}
                </span>
                <span className="text-xs text-ivory/60">
                  {u.enrollments.length === 0
                    ? "—"
                    : u.enrollments.map((e) => `${e.course.title}${e.status === "ACTIVE" ? "" : e.status === "PENDING" ? " (ждёт)" : " (отозван)"}`).join(", ")}
                </span>
                <span className="text-xs text-ivory/45">{formatDate(u.createdAt)}</span>
                <span className="text-xs text-ivory/45">{u.lastActiveAt ? formatDate(u.lastActiveAt, true) : "—"}</span>
              </Link>
            </li>
          ))}
          {users.length === 0 && <li className="px-6 py-10 text-center text-sm text-ivory/45">Никого не найдено</li>}
        </ul>
      </div>

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Страницы">
          {page > 1 && <Link href={qs({ page: String(page - 1) })} className={buttonClass("outline", "sm")}>← Назад</Link>}
          <span className="px-3 text-sm text-ivory/50">{page} / {pages}</span>
          {page < pages && <Link href={qs({ page: String(page + 1) })} className={buttonClass("outline", "sm")}>Вперёд →</Link>}
        </nav>
      )}
    </>
  );
}
