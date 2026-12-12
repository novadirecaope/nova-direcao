import type { Metadata, Viewport } from "next";
import { Inter, Saira } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const saira = Saira({
  subsets: ["latin"],
  variable: "--font-saira",
  display: "swap",
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Nova Direção | Especialistas em direção automotiva",
    template: "%s | Nova Direção",
  },
  description:
    "Caixas de direção hidráulica, mecânica e elétrica, bombas e componentes. Mais de 20 anos de experiência, atendimento em todo o Brasil.",
  applicationName: "Nova Direção",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Nova Direção" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#022646",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${saira.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
