import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "ghost" | "outline" | "danger" | "dark";
type Size = "sm" | "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-300 ease-premium disabled:pointer-events-none disabled:opacity-50 select-none whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary:
    "bg-ivory text-midnight hover:bg-white hover:shadow-[0_10px_40px_-10px_rgb(248_244_236/0.55)] hover:-translate-y-0.5 active:translate-y-0",
  dark: "bg-midnight text-ivory hover:bg-midnight-700 hover:-translate-y-0.5 hover:shadow-[0_10px_40px_-12px_rgb(13_27_42/0.6)]",
  outline: "border border-ivory/25 text-ivory hover:border-ivory/60 hover:bg-ivory/5",
  ghost: "text-ivory/75 hover:text-ivory hover:bg-ivory/5",
  danger: "border border-rec/40 text-[#ff8a85] hover:bg-rec/10 hover:border-rec/70",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-[15px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

type LinkButtonProps = { href: string; variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function LinkButton({ href, variant, size, className, children }: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}
