"use client";

import { useActionState } from "react";
import { requestPurchaseAction } from "@/actions/lessons";
import { FormMessage, SubmitButton, Textarea } from "@/components/ui/form";

export function PurchaseRequest({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(requestPurchaseAction, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="courseId" value={courseId} />
      <FormMessage state={state} />
      <Textarea name="note" maxLength={300} placeholder="Комментарий к оплате: способ, дата, номер перевода (необязательно)" className="min-h-20 text-sm" />
      <SubmitButton pendingText="Отправляем…">Я оплатил — отправить заявку</SubmitButton>
    </form>
  );
}
