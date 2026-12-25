import { BookOpen, ClipboardCheck, LayoutGrid, ScrollText, Settings, Users, GraduationCap } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { AppShell, type ShellNavItem } from "@/components/dashboard/app-shell";

export const metadata = { title: { default: "Админ-панель", template: "%s · Админ · Alik Frame" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Server-side role check against the DB session — hiding links in the UI is not the protection.
  const { user } = await requireAdmin();
  const i = "size-4";
  const nav: ShellNavItem[] = [
    { href: "/admin", label: "Обзор", icon: <LayoutGrid className={i} strokeWidth={1.5} />, exact: true },
    { href: "/admin/requests", label: "Заявки", icon: <ClipboardCheck className={i} strokeWidth={1.5} /> },
    { href: "/admin/users", label: "Пользователи", icon: <Users className={i} strokeWidth={1.5} /> },
    { href: "/admin/courses", label: "Курсы и уроки", icon: <BookOpen className={i} strokeWidth={1.5} /> },
    { href: "/admin/logs", label: "Журнал", icon: <ScrollText className={i} strokeWidth={1.5} /> },
    { href: "/admin/settings", label: "Настройки", icon: <Settings className={i} strokeWidth={1.5} /> },
    { href: "/dashboard", label: "Кабинет ученика", icon: <GraduationCap className={i} strokeWidth={1.5} />, exact: true },
  ];
  return (
    <AppShell nav={nav} user={user} badge="admin">
      {children}
    </AppShell>
  );
}
