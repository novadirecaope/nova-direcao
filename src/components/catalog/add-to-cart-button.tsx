"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ShoppingCart } from "lucide-react";
import { useCart, type CartLine } from "@/features/cart/store";
import { track } from "@/features/analytics/client";
import { cn } from "@/lib/utils";

export function AddToCartButton({
  product,
  quantity = 1,
  notes,
  className,
  size = "md",
  label = "Adicionar ao carrinho",
}: {
  product: Omit<CartLine, "quantity" | "notes">;
  quantity?: number;
  notes?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);

  function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    add({ ...product, notes: notes || undefined }, quantity);
    track("add_to_cart", { productId: product.productId, valueCents: (product.unitPriceCents ?? 0) * quantity, metadata: { quantity } });
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  }

  const sizes = { sm: "h-10 px-3 text-sm", md: "h-11 px-4 text-sm", lg: "h-14 px-6 text-base" };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl font-semibold text-white transition-all active:scale-[0.97]",
        done ? "bg-emerald-600" : "bg-brand-red hover:bg-brand-red-dark",
        sizes[size],
        className,
      )}
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.span key="ok" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} className="inline-flex items-center gap-2">
            <Check className="size-4" /> Adicionado
          </motion.span>
        ) : (
          <motion.span key="add" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} className="inline-flex items-center gap-2">
            <ShoppingCart className="size-4" /> {label}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
