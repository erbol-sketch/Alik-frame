"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function NavLink({ href, exact, children }: { href: string; exact?: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm transition-all duration-300",
        active ? "bg-ivory text-midnight" : "text-ivory/60 hover:bg-ivory/5 hover:text-ivory",
      )}
    >
      {children}
    </Link>
  );
}
