import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatPrice(cents: number | null | undefined) {
  if (cents == null) return "Sob consulta";
  return brl.format(cents / 100);
}

export function formatOrderNumber(n: number) {
  return `ND-${String(n).padStart(6, "0")}`;
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}
