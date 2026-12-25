import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { LinkButton } from "@/components/ui/button";
import { getAuth } from "@/lib/auth/session";
import { MobileMenu } from "./mobile-menu";

const nav = [
  { href: "/#about", label: "О курсе" },
  { href: "/#program", label: "Программа" },
  { href: "/#works", label: "Работы" },
  { href: "/#author", label: "Автор" },
  { href: "/#faq", label: "FAQ" },
];

export async function SiteHeader() {
  const auth = await getAuth();
  const cabinet = auth?.user.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <div className="glass-strong mx-auto flex h-16 max-w-7xl items-center justify-between rounded-full pl-5 pr-2 sm:pl-6">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-full px-4 py-2 text-[13px] text-ivory/65 transition hover:bg-ivory/5 hover:text-ivory">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {auth ? (
            <LinkButton href={cabinet} size="sm">
              Личный кабинет
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm" className="max-sm:hidden">
                Войти
              </LinkButton>
              <LinkButton href="/register" size="sm" className="max-[399px]:px-3.5">
                <span className="min-[400px]:hidden">Начать</span>
                <span className="max-[399px]:hidden">Начать обучение</span>
              </LinkButton>
            </>
          )}
          <MobileMenu items={nav} loggedIn={Boolean(auth)} />
        </div>
      </div>
    </header>
  );
}
