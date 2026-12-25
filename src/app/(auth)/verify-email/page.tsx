import type { Metadata } from "next";
import { CheckCircle2, XCircle } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import { LinkButton } from "@/components/ui/button";
import { verifyEmailToken } from "@/services/email-verification";

export const metadata: Metadata = { title: "Подтверждение email" };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const ok = token ? await verifyEmailToken(token) : false;
  return (
    <AuthCard title={ok ? "Email подтверждён" : "Ссылка недействительна"}>
      <div className="flex flex-col items-center gap-5 py-4 text-center">
        {ok ? <CheckCircle2 className="size-12 text-success" strokeWidth={1.2} /> : <XCircle className="size-12 text-[#ff8a85]" strokeWidth={1.2} />}
        <p className="text-ivory/65">
          {ok
            ? "Спасибо! Теперь вам доступны уроки, к которым открыт доступ."
            : "Ссылка устарела или уже использована. Отправьте письмо повторно из личного кабинета."}
        </p>
        <LinkButton href="/dashboard" className="w-full">
          В личный кабинет
        </LinkButton>
      </div>
    </AuthCard>
  );
}
