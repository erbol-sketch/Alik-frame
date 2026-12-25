import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetForm } from "@/components/auth/reset-form";
import { LinkButton } from "@/components/ui/button";

export const metadata: Metadata = { title: "Новый пароль" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token)
    return (
      <AuthCard title="Ссылка недействительна" subtitle="Запросите восстановление пароля заново.">
        <LinkButton href="/forgot-password" className="w-full">
          Восстановить пароль
        </LinkButton>
      </AuthCard>
    );
  return (
    <AuthCard title="Новый пароль" subtitle="После смены пароля все устройства выйдут из аккаунта" footer={<Link href="/login" className="hover:text-ivory">← Ко входу</Link>}>
      <ResetForm token={token} />
    </AuthCard>
  );
}
