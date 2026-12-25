import { LinkButton } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark className="mx-auto h-16 text-ivory" />
        <p className="mt-8 font-display text-6xl font-light">404</p>
        <p className="mt-3 text-ivory/55">Кадр не найден. Возможно, страница удалена или у вас нет к ней доступа.</p>
        <LinkButton href="/" className="mt-8">На главную</LinkButton>
      </div>
    </main>
  );
}
