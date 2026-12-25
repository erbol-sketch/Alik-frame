import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/ui/logo";
import { NavLink } from "./nav-link";
import { ScrollNav } from "./scroll-nav";

export type ShellNavItem = { href: string; label: string; icon: ReactNode; exact?: boolean };

/** Shared chrome for the student dashboard and the admin panel. */
export function AppShell({
  nav,
  user,
  badge,
  children,
}: {
  nav: ShellNavItem[];
  user: { firstName: string; lastName: string; email: string };
  badge?: string;
  children: ReactNode;
}) {
  const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden className="pointer-events-none fixed -left-40 -top-40 size-[40rem] rounded-full bg-[#1d3550] opacity-40 blur-[160px]" />
      <aside className="glass-strong fixed inset-y-4 left-4 z-40 hidden w-64 flex-col rounded-[2rem] p-5 lg:flex">
        <div className="flex items-center justify-between px-2">
          <Logo href="/" />
          {badge && <span className="rounded-full border border-ivory/20 px-2 py-0.5 text-[10px] uppercase tracking-widest text-ivory/60">{badge}</span>}
        </div>
        <nav className="mt-10 flex flex-col gap-1" aria-label="Меню кабинета">
          {nav.map((item) => (
            <NavLink key={item.href} href={item.href} exact={item.exact}>
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="flex items-center gap-3 rounded-2xl border border-ivory/10 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ivory font-display text-xs text-midnight">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm">{user.firstName} {user.lastName}</span>
              <span className="block truncate text-xs text-ivory/45">{user.email}</span>
            </span>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-ivory/55 transition hover:bg-ivory/5 hover:text-ivory">
              <LogOut className="size-4" strokeWidth={1.5} /> Выйти
            </button>
          </form>
        </div>
      </aside>

      {/* mobile / tablet top bar */}
      <header className="glass-strong sticky top-0 z-40 lg:hidden">
        <div className="flex h-16 items-center justify-between px-5">
          <Logo href="/" />
          <form action={logoutAction}>
            <button type="submit" className="grid size-10 place-items-center rounded-full text-ivory/60 hover:bg-ivory/10" aria-label="Выйти">
              <LogOut className="size-4" strokeWidth={1.5} />
            </button>
          </form>
        </div>
        <ScrollNav label="Меню кабинета">
          {nav.map((item) => (
            <NavLink key={item.href} href={item.href} exact={item.exact}>
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </ScrollNav>
      </header>

      <main className="relative px-5 py-8 sm:px-8 lg:ml-72 lg:py-10 lg:pr-10">
        <div className="mx-auto min-w-0 max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-3xl font-light sm:text-4xl">{title}</h1>
        {subtitle && <div className="mt-2 text-ivory/55">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
