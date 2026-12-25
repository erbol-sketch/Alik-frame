"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/validation/form";
import { cn } from "@/lib/cn";
import { SubmitButton } from "./form";
import { buttonClass } from "./button";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

type Props = {
  action: Action;
  /** Hidden fields sent with the form */
  fields?: Record<string, string>;
  label: ReactNode;
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
  /** Ask for a second click before submitting (for destructive actions) */
  confirm?: string;
  children?: ReactNode;
  className?: string;
};

/** Small self-contained form for one admin action with inline result feedback. */
export function ActionForm({ action, fields, label, variant = "outline", size = "sm", confirm, children, className }: Props) {
  const [state, formAction] = useActionState(action, {});
  const [armed, setArmed] = useState(false);

  return (
    <form action={formAction} className={cn("flex flex-col gap-2", className)} onSubmit={() => setArmed(false)}>
      {fields && Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {confirm && !armed ? (
        <button type="button" className={buttonClass(variant, size)} onClick={() => setArmed(true)}>
          {label}
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton variant={confirm ? "danger" : variant} size={size}>
            {confirm ?? label}
          </SubmitButton>
          {confirm && (
            <button type="button" className={buttonClass("ghost", size)} onClick={() => setArmed(false)}>
              Отмена
            </button>
          )}
        </div>
      )}
      {(state.error || state.message || state.fieldErrors) && (
        <p role="status" className={cn("text-xs", state.error || state.fieldErrors ? "text-[#ff8a85]" : "text-success")}>
          {state.error ?? (state.fieldErrors ? Object.values(state.fieldErrors)[0] : state.message)}
        </p>
      )}
    </form>
  );
}
