"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function MobileMenu({ items, loggedIn }: { items: { href: string; label: string }[]; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        className="grid size-10 place-items-center rounded-full text-ivory/80 transition hover:bg-ivory/10"
      >
        {open ? <X className="size-5" strokeWidth={1.5} /> : <Menu className="size-5" strokeWidth={1.5} />}
      </button>
      {open && (
        <div className="glass-strong absolute inset-x-4 top-24 animate-fade-up rounded-3xl p-3 sm:inset-x-6">
          {items.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-ivory/80 hover:bg-ivory/5">
              {item.label}
            </Link>
          ))}
          {!loggedIn && (
            <Link href="/login" className="mt-1 block rounded-2xl px-4 py-3 text-ivory hover:bg-ivory/5">
              Войти
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
