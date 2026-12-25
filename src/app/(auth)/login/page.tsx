import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { redirectIfAuthenticated } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await redirectIfAuthenticated();
  const { next } = await searchParams;
  return (
    <AuthCard
      title="С возвращением"
      subtitle="Войдите, чтобы продолжить обучение"
      footer={
        <>
          Нет аккаунта?{" "}
          <Link href="/register" className="text-ivory underline-offset-4 hover:underline">
            Зарегистрироваться
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthCard>
  );
}
