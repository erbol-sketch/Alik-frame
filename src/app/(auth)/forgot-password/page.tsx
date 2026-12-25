import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = { title: "Восстановление пароля" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Восстановление"
      subtitle="Укажите email — мы пришлём ссылку для смены пароля"
      footer={<Link href="/login" className="hover:text-ivory">← Вернуться ко входу</Link>}
    >
      <ForgotForm />
    </AuthCard>
  );
}
