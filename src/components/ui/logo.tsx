import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/cn";

/** Vector version of the Alik Frame mark: viewfinder frame, stylised "A" with a swoosh and the REC dot. */
export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: the logo appears several times per page and some copies are display:none,
  // which would break a shared gradient id.
  const gradientId = `af-a-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 120 100" fill="none" aria-hidden className={cn("h-8 w-auto", className)}>
      <defs>
        <linearGradient id={gradientId} x1="40" y1="20" x2="86" y2="84" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#B9B4AC" />
        </linearGradient>
      </defs>
      <g stroke="currentColor" strokeOpacity=".55" strokeWidth="2.2" strokeLinecap="round">
        <path d="M4 24V11a7 7 0 0 1 7-7h16" />
        <path d="M93 4h16a7 7 0 0 1 7 7v13" />
        <path d="M4 76v13a7 7 0 0 0 7 7h16" />
        <path d="M93 96h16a7 7 0 0 0 7-7V76" />
      </g>
      <path d="M33 84 56 18h11l22 66H77L61.5 36 45 84Z" fill={`url(#${gradientId})`} />
      <path d="M42 70c14-15 33-26 60-31-24 7-41 18-53 34Z" fill="currentColor" />
      <circle cx="104" cy="17" r="4" className="fill-rec animate-rec" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-3", className)} aria-label="Alik Frame — на главную">
      <LogoMark className="h-8 text-ivory transition-transform duration-500 ease-premium group-hover:scale-105" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[13px] font-light tracking-[0.42em] text-ivory">ALIK</span>
        <span className="mt-1 text-[9px] tracking-[0.62em] text-ivory/60">FRAME</span>
      </span>
    </Link>
  );
}
