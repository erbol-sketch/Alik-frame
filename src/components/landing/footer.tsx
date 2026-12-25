import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { landing } from "@/content/landing";

export function SiteFooter() {
  const { contacts } = landing;
  const links = [
    contacts.instagram && { href: contacts.instagram, label: "Instagram" },
    contacts.telegram && { href: contacts.telegram, label: "Telegram" },
    contacts.email && { href: `mailto:${contacts.email}`, label: contacts.email },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <footer className="border-t border-ivory/10 bg-midnight-900 px-5 py-14 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-5 text-sm text-ivory/45">Авторская академия мобильной видеосъёмки, монтажа и создания контента.</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-14 gap-y-3 text-sm text-ivory/60" aria-label="Подвал">
          <Link href="/#program" className="hover:text-ivory">Программа</Link>
          <Link href="/login" className="hover:text-ivory">Войти</Link>
          <Link href="/#faq" className="hover:text-ivory">FAQ</Link>
          <Link href="/register" className="hover:text-ivory">Регистрация</Link>
          {links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-ivory">
              {l.label}
            </a>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-12 max-w-7xl text-xs text-ivory/35">
        © {new Date().getFullYear()} Alik Frame Academy. Все материалы курса защищены авторским правом. Копирование и распространение запрещены.
      </p>
    </footer>
  );
}
