"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { ProductPlaceholder } from "./product-placeholder";
import { cn } from "@/lib/utils";

type Img = { url: string; alt: string | null };

export function ProductGallery({ images, name, isDemo }: { images: Img[]; name: string; isDemo: boolean }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const current = images[i];
  const go = (d: number) => setI((v) => (v + d + images.length) % images.length);

  return (
    <div>
      <div
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl border border-line bg-surface"
        onMouseMove={(e) => {
          if (!current) return;
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        onClick={() => current && setLightbox(true)}
      >
        {current ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={current.url} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <Image
                src={current.url}
                alt={current.alt ?? name}
                fill
                priority
                sizes="(min-width:1024px) 50vw, 100vw"
                className="object-cover transition-transform duration-200"
                style={zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <ProductPlaceholder />
        )}
        {isDemo ? <span className="absolute left-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950">Produto de exemplo</span> : null}
        {current ? (
          <span className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-navy-900 shadow sm:inline-flex">
            <ZoomIn className="size-3.5" /> Passe o mouse ou clique para ampliar
          </span>
        ) : null}
        {images.length > 1 ? (
          <>
            <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow sm:hidden" aria-label="Imagem anterior"><ChevronLeft className="size-5" /></button>
            <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow sm:hidden" aria-label="Próxima imagem"><ChevronRight className="size-5" /></button>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setI(idx)}
              className={cn("relative size-20 shrink-0 overflow-hidden rounded-xl border-2 transition", idx === i ? "border-navy-900" : "border-transparent opacity-70 hover:opacity-100")}
              aria-label={`Ver imagem ${idx + 1}`}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      <AnimatePresence>
        {lightbox && current ? (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-950/95 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(false)}
            role="dialog"
            aria-label="Imagem ampliada"
          >
            <button type="button" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Fechar"><X className="size-6" /></button>
            {images.length > 1 ? (
              <>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-4 grid size-12 place-items-center rounded-full bg-white/10 text-white" aria-label="Anterior"><ChevronLeft className="size-6" /></button>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-4 grid size-12 place-items-center rounded-full bg-white/10 text-white" aria-label="Próxima"><ChevronRight className="size-6" /></button>
              </>
            ) : null}
            <div className="relative h-[80dvh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
              <Image src={current.url} alt={current.alt ?? name} fill sizes="100vw" className="object-contain" />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
