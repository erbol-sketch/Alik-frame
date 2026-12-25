import { SiteHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { About } from "@/components/landing/about";
import { Program } from "@/components/landing/program";
import { Works } from "@/components/landing/works";
import { Author } from "@/components/landing/author";
import { Faq } from "@/components/landing/faq";
import { SiteFooter } from "@/components/landing/footer";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <About />
        <Program />
        <Works />
        <Author />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
