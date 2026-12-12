"use client";

import { useEffect, useState } from "react";
import { useCart, cartCount } from "@/features/cart/store";

export function CartBadge() {
  const count = useCart((s) => cartCount(s.lines));
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- evita divergência de hidratação com o localStorage
  useEffect(() => setMounted(true), []);
  if (!mounted || count === 0) return null;
  return (
    <span className="absolute right-0.5 top-0.5 min-w-5 rounded-full bg-brand-red px-1 text-center text-[11px] font-bold leading-5 text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}
