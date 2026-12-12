import type { Metadata } from "next";
import { ContentPageView } from "@/components/site/content-page";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Política de Trocas e Garantia",
  description: "Condições de troca, devolução e garantia dos produtos Nova Direção.",
  alternates: { canonical: "/politica-de-trocas-e-garantia" },
};

export default function Page() {
  return <ContentPageView slug="politica-de-trocas-e-garantia" text="Condições para troca, devolução e garantia dos produtos." />;
}
