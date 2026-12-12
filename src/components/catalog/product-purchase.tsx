"use client";

import { useState } from "react";
import { Minus, Plus, MessageCircle } from "lucide-react";
import { AddToCartButton } from "./add-to-cart-button";
import { MAX_QTY, type CartLine } from "@/features/cart/store";
import { whatsappLink } from "@/lib/whatsapp";

export function ProductPurchase({ product, whatsapp }: { product: Omit<CartLine, "quantity" | "notes">; whatsapp: string }) {
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const ask = whatsappLink(whatsapp, `Olá! Tenho uma dúvida sobre o produto ${product.name} (Cód. ${product.code}).`);

  const stepper = (
    <div className="inline-flex h-14 items-center rounded-xl border border-line bg-white">
      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-12 place-items-center text-navy-900 hover:bg-surface" aria-label="Diminuir quantidade"><Minus className="size-4" /></button>
      <input
        value={qty}
        onChange={(e) => setQty(Math.min(MAX_QTY, Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)))}
        inputMode="numeric"
        aria-label="Quantidade"
        className="h-full w-14 border-x border-line text-center font-semibold focus:outline-none"
      />
      <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} className="grid h-full w-12 place-items-center text-navy-900 hover:bg-surface" aria-label="Aumentar quantidade"><Plus className="size-4" /></button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="obs" className="mb-1.5 block text-sm font-medium text-navy-900">Observações para este item (opcional)</label>
        <textarea
          id="obs"
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 300))}
          placeholder="Ex.: veículo, ano, motor ou dúvida sobre a peça"
          className="min-h-20 w-full rounded-xl border border-line px-3.5 py-2.5 text-[15px] focus:border-navy-900 focus:outline-none focus:ring-4 focus:ring-navy-900/10"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {stepper}
        <AddToCartButton product={product} quantity={qty} notes={notes} size="lg" className="hidden flex-1 sm:inline-flex" />
      </div>
      <a href={ask} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-source="produto-duvida" className="inline-flex items-center gap-2 text-sm font-semibold text-cta hover:text-cta-hover">
        <MessageCircle className="size-4" /> Tirar dúvida sobre este produto no WhatsApp
      </a>

      {/* Barra fixa no celular */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-white/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur sm:hidden">
        <AddToCartButton product={product} quantity={qty} notes={notes} size="lg" className="flex-1" label={qty > 1 ? `Adicionar ${qty} ao carrinho` : "Adicionar ao carrinho"} />
      </div>
    </div>
  );
}
