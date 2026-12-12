import type { Metadata } from "next";
import { ContentPageView } from "@/components/site/content-page";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Privacidade e cookies",
  description: "Como a Nova Direção trata dados pessoais e cookies, conforme a LGPD.",
  alternates: { canonical: "/privacidade" },
};

export default function Page() {
  return <ContentPageView slug="privacidade" text="Como tratamos seus dados e cookies, em conformidade com a LGPD." />;
}
