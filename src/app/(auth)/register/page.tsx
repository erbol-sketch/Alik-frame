import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { redirectIfAuthenticated } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Регистрация" };

export default async function RegisterPage() {
  await redirectIfAuthenticated();
  return (
    <AuthCard
      title="Начать обучение"
      subtitle="Создайте аккаунт — доступ к курсу откроется после подтверждения оплаты"
      footer={
        <>
          Уже есть аккаунт?{" "}
          <Link href="/login" className="text-ivory underline-offset-4 hover:underline">
            Войти
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
