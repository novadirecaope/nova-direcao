"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function WhatsAppFloat({ href }: { href: string }) {
  const pathname = usePathname();
  // Sobe no celular onde há barra fixa inferior (produto e carrinho)
  const raised = /^\/produtos\/.+/.test(pathname) || pathname === "/carrinho";
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-track="whatsapp_click"
      data-track-source="flutuante"
      aria-label="Conversar no WhatsApp"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.8, type: "spring", stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      className={cn("fixed right-4 z-40", raised ? "bottom-24" : "bottom-5", " grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgb(0_0_0/0.45)] sm:bottom-6 sm:right-6 sm:size-16")}
    >
      <svg viewBox="0 0 32 32" className="size-7 sm:size-8" fill="currentColor" aria-hidden>
        <path d="M16.004 3C8.82 3 3 8.82 3 16c0 2.293.6 4.533 1.74 6.507L3 29l6.68-1.713A12.95 12.95 0 0 0 16.004 29C23.18 29 29 23.18 29 16S23.18 3 16.004 3Zm0 23.6a10.56 10.56 0 0 1-5.387-1.473l-.387-.227-3.967 1.013 1.06-3.86-.253-.4A10.52 10.52 0 0 1 5.4 16c0-5.84 4.76-10.6 10.604-10.6 5.84 0 10.596 4.76 10.596 10.6 0 5.84-4.756 10.6-10.596 10.6Zm5.813-7.94c-.32-.16-1.887-.933-2.18-1.04-.293-.107-.507-.16-.72.16-.213.32-.827 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.347-.497-2.567-1.587-.947-.847-1.587-1.893-1.773-2.213-.187-.32-.02-.493.14-.653.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.987-2.373-.26-.623-.524-.54-.72-.55l-.613-.01a1.18 1.18 0 0 0-.853.4c-.293.32-1.12 1.093-1.12 2.667 0 1.573 1.147 3.093 1.307 3.307.16.213 2.253 3.44 5.46 4.827.763.33 1.358.527 1.822.674.766.243 1.463.209 2.014.127.614-.092 1.887-.772 2.153-1.517.267-.747.267-1.387.187-1.52-.08-.133-.293-.213-.613-.373Z" />
      </svg>
    </motion.a>
  );
}
