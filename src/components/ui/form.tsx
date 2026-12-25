"use client";

import { useFormStatus } from "react-dom";
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { buttonClass } from "./button";

const fieldBase =
  "w-full rounded-2xl border border-ivory/12 bg-ivory/[0.04] px-4 text-[15px] text-ivory placeholder:text-ivory/30 outline-none transition-all duration-300 focus:border-ivory/50 focus:bg-ivory/[0.07] aria-[invalid=true]:border-rec/60";

/** Field gives its control a unique DOM id, so two forms on one page never clash. */
const FieldIdContext = createContext<string | null>(null);
const useFieldId = (name?: string) => useContext(FieldIdContext) ?? name;

type FieldProps = { label: string; name: string; error?: string; hint?: string; children?: ReactNode };

export function Field({ label, name, error, hint, children }: FieldProps) {
  const id = `${name}-${useId()}`;
  return (
    <FieldIdContext.Provider value={id}>
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[12px] font-medium uppercase tracking-[0.16em] text-ivory/55">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[13px] text-[#ff8a85]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-ivory/40">{hint}</p>
      ) : null}
    </div>
    </FieldIdContext.Provider>
  );
}

export function Input({ className, name, error, ...props }: ComponentProps<"input"> & { error?: string }) {
  const id = useFieldId(name);
  return (
    <input
      id={id}
      name={name}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={cn(fieldBase, "h-12", className)}
      {...props}
    />
  );
}

export function Textarea({ className, name, ...props }: ComponentProps<"textarea">) {
  const id = useFieldId(name);
  return <textarea id={id} name={name} className={cn(fieldBase, "min-h-28 py-3 leading-relaxed", className)} {...props} />;
}

export function Select({ className, name, ...props }: ComponentProps<"select">) {
  const id = useFieldId(name);
  return <select id={id} name={name} className={cn(fieldBase, "h-12 appearance-none [&>option]:bg-midnight", className)} {...props} />;
}

export function Checkbox({ label, name, defaultChecked, hint }: { label: string; name: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ivory/10 bg-ivory/[0.03] p-4 transition hover:border-ivory/25">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-[#f8f4ec]" />
      <span>
        <span className="block text-sm">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-ivory/45">{hint}</span>}
      </span>
    </label>
  );
}

type SubmitProps = {
  children: ReactNode;
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
  className?: string;
  pendingText?: string;
};

export function SubmitButton({ children, variant = "primary", size = "md", className, pendingText }: SubmitProps) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size, className)}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { ok?: boolean; message?: string; error?: string } }) {
  if (state.error)
    return (
      <div role="alert" className="rounded-2xl border border-rec/30 bg-rec/10 px-4 py-3 text-sm text-[#ffb4b0]">
        {state.error}
      </div>
    );
  if (state.ok && state.message)
    return (
      <div role="status" className="rounded-2xl border border-success/25 bg-success/10 px-4 py-3 text-sm text-success">
        {state.message}
      </div>
    );
  return null;
}
