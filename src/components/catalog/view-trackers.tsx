"use client";

import { useEffect } from "react";
import { track } from "@/features/analytics/client";

export function CategoryViewTracker({ categoryId }: { categoryId: string }) {
  useEffect(() => { track("category_view", { categoryId }); }, [categoryId]);
  return null;
}

export function ProductViewTracker({ productId, valueCents }: { productId: string; valueCents: number | null }) {
  useEffect(() => { track("product_view", { productId, valueCents: valueCents ?? undefined }); }, [productId, valueCents]);
  return null;
}
