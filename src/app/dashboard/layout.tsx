import { BookOpen, LayoutGrid, Settings, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { AppShell, type ShellNavItem } from "@/components/dashboard/app-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  const icon = "size-4";
  const nav: ShellNavItem[] = [
    { href: "/dashboard", label: "Обзор", icon: <LayoutGrid className={icon} strokeWidth={1.5} />, exact: true },
    { href: "/dashboard/courses", label: "Курсы", icon: <BookOpen className={icon} strokeWidth={1.5} /> },
    { href: "/dashboard/settings", label: "Настройки", icon: <Settings className={icon} strokeWidth={1.5} /> },
    ...(user.role === "ADMIN" ? [{ href: "/admin", label: "Админ-панель", icon: <ShieldCheck className={icon} strokeWidth={1.5} /> }] : []),
  ];
  return (
    <AppShell nav={nav} user={user}>
      {children}
    </AppShell>
  );
}
