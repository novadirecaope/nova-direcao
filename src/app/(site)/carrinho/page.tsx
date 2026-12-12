import type { Metadata } from "next";
import { getSetting } from "@/features/content/settings";
import { PageHero } from "@/components/site/page-hero";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false, follow: true } };

export default async function CartPage() {
  const contact = await getSetting("contact");
  return (
    <>
      <PageHero title="Seu carrinho" text="Revise os itens e envie o pedido para a nossa equipe pelo WhatsApp." crumbs={[{ label: "Carrinho" }]} />
      <CartView whatsappDisplay={contact.whatsappDisplay} />
    </>
  );
}
