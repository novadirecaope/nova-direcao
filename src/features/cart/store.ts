"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  code: string;
  imageUrl: string | null;
  unitPriceCents: number | null; // apenas exibição; o servidor recalcula ao gerar o pedido
  quantity: number;
  notes?: string;
};

type CartState = {
  lines: CartLine[];
  notes: string;
  add: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  setLineNotes: (productId: string, notes: string) => void;
  remove: (productId: string) => void;
  setNotes: (notes: string) => void;
  clear: () => void;
};

export const MAX_QTY = 999;

/** Carrinho guardado no navegador (cookie/armazenamento necessário, sem rastreamento). */
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      notes: "",
      add: (line, quantity = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === line.productId);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.productId === line.productId
                  ? { ...l, ...line, quantity: Math.min(MAX_QTY, l.quantity + quantity), notes: line.notes ?? l.notes }
                  : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, quantity: Math.min(MAX_QTY, Math.max(1, quantity)) }] };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          lines: s.lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, Math.max(1, Math.floor(quantity) || 1)) } : l)),
        })),
      setLineNotes: (productId, notes) =>
        set((s) => ({ lines: s.lines.map((l) => (l.productId === productId ? { ...l, notes: notes.slice(0, 300) } : l)) })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      setNotes: (notes) => set({ notes: notes.slice(0, 1000) }),
      clear: () => set({ lines: [], notes: "" }),
    }),
    { name: "nd-cart", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.quantity, 0);
}
