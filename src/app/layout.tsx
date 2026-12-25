import type { Metadata, Viewport } from "next";
import { Manrope, Unbounded } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope", display: "swap" });
const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "500"],
  variable: "--font-unbounded",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Alik Frame Academy — мобильная видеосъёмка", template: "%s · Alik Frame Academy" },
  description:
    "Авторская академия мобильной видеосъёмки: съёмка на смартфон, свет, композиция, монтаж и создание контента.",
  icons: { icon: "/logo.png" },
};

export const viewport: Viewport = { themeColor: "#0D1B2A", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={`${manrope.variable} ${unbounded.variable}`}>
      <body>{children}</body>
    </html>
  );
}
