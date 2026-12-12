"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Copy, LoaderCircle, MessageCircle, Minus, Plus, ShoppingCart, Trash2, Info } from "lucide-react";
import { useCart, MAX_QTY } from "@/features/cart/store";
import { track, getAttribution } from "@/features/analytics/client";
import { formatPrice } from "@/lib/utils";
import { ProductPlaceholder } from "@/components/catalog/product-placeholder";
import { buttonClasses } from "@/components/ui/button";

type Done = { number: string; whatsappUrl: string; message: string; token: string; removed: number };

export function CartView({ whatsappDisplay }: { whatsappDisplay: string }) {
  const { lines, notes, setQuantity, remove, setNotes, setLineNotes, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [copied, setCopied] = useState(false);
  const openedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);

  useEffect(() => {
    openedAt.current = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrinho vem do localStorage, só existe no navegador
    setMounted(true);
  }, []);
  useEffect(() => {
    if (mounted && lines.length > 0) track("checkout_start", { valueCents: lines.reduce((s, l) => s + (l.unitPriceCents ?? 0) * l.quantity, 0) });
    // apenas ao abrir o carrinho
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  const total = lines.reduce((s, l) => s + (l.unitPriceCents ?? 0) * l.quantity, 0);
  const hasOnRequest = lines.some((l) => l.unitPriceCents == null);
  const count = lines.reduce((n, l) => n + l.quantity, 0);

  async function finalize() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, notes: l.notes || null })),
          notes: notes || null,
          customerName: name || null,
          customerPhone: phone || null,
          website: honeypot.current?.value ?? "",
          startedAt: openedAt.current,
          ...getAttribution(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível registrar o pedido.");
      setDone(json);
      clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Abre o WhatsApp (no celular abre o aplicativo)
      setTimeout(() => { window.location.href = json.whatsappUrl; }, 900);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado.");
    } finally {
      setPending(false);
    }
  }

  if (!mounted) {
    return <div className="container-site py-16"><div className="skeleton h-64 w-full" /></div>;
  }

  if (done) {
    return (
      <div className="container-site py-14">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-8 text-center shadow-[var(--shadow-card)]">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="mx-auto grid size-16 place-items-center rounded-full bg-cta-soft text-cta">
            <CheckCircle2 className="size-9" />
          </motion.div>
          <p className="mt-5 text-sm font-semibold uppercase tracking-widest text-ink-soft">Pedido registrado</p>
          <h2 className="mt-1 font-display text-4xl font-bold italic">{done.number}</h2>
          <p className="mt-3 text-ink-soft">Estamos abrindo o WhatsApp com o resumo do pedido. Nossa equipe confirma disponibilidade, frete e pagamento por lá.</p>
          {done.removed > 0 ? <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{done.removed} item(ns) não estavam mais disponíveis e ficaram fora do pedido.</p> : null}
          <a href={done.whatsappUrl} className={buttonClasses("primary", "lg", "mt-6 w-full")}>
            <MessageCircle className="size-5" /> Abrir WhatsApp
          </a>
          <button
            type="button"
            onClick={async () => { await navigator.clipboard.writeText(done.message); setCopied(true); }}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-navy-900 hover:underline"
          >
            <Copy className="size-4" /> {copied ? "Mensagem copiada" : "Copiar mensagem do pedido"}
          </button>
          <p className="mt-6 text-xs text-ink-soft">WhatsApp da Nova Direção: {whatsappDisplay}</p>
          <Link href={`/pedido/${done.token}`} className="mt-2 inline-block text-xs text-ink-soft underline">Ver resumo do pedido</Link>
        </motion.div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-site py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-navy-200 bg-white p-10 text-center">
          <ShoppingCart className="mx-auto size-10 text-navy-300" />
          <h2 className="mt-4 text-2xl font-bold">Seu carrinho está vazio</h2>
          <p className="mt-2 text-ink-soft">Explore o catálogo e adicione as peças que você precisa.</p>
          <Link href="/produtos" className={buttonClasses("primary", "lg", "mt-6")}>Ver produtos</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-site grid gap-8 py-10 pb-36 lg:grid-cols-[1fr_380px] lg:pb-16">
      <div>
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.li key={l.productId} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30, height: 0, marginTop: 0 }} className="overflow-hidden rounded-2xl border border-line bg-white p-4">
                <div className="flex gap-4">
                  <Link href={`/produtos/${l.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface sm:size-24">
                    {l.imageUrl ? <Image src={l.imageUrl} alt="" fill sizes="96px" className="object-cover" /> : <ProductPlaceholder label="" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/produtos/${l.slug}`} className="line-clamp-2 font-semibold text-navy-900 hover:underline">{l.name}</Link>
                        <p className="text-xs text-ink-soft">Cód. {l.code} · {formatPrice(l.unitPriceCents)} un.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => { remove(l.productId); track("remove_from_cart", { productId: l.productId, metadata: { quantity: l.quantity } }); }}
                        className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-surface hover:text-navy-900"
                        aria-label={`Remover ${l.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="inline-flex h-10 items-center rounded-lg border border-line">
                        <button type="button" onClick={() => { setQuantity(l.productId, l.quantity - 1); track("update_quantity", { productId: l.productId, metadata: { quantity: l.quantity - 1 } }); }} disabled={l.quantity <= 1} className="grid h-full w-10 place-items-center disabled:opacity-30" aria-label="Diminuir"><Minus className="size-4" /></button>
                        <input
                          value={l.quantity}
                          inputMode="numeric"
                          aria-label="Quantidade"
                          onChange={(e) => setQuantity(l.productId, Math.min(MAX_QTY, Number(e.target.value.replace(/\D/g, "")) || 1))}
                          onBlur={() => track("update_quantity", { productId: l.productId, metadata: { quantity: l.quantity } })}
                          className="h-full w-12 border-x border-line text-center text-sm font-semibold focus:outline-none"
                        />
                        <button type="button" onClick={() => { setQuantity(l.productId, l.quantity + 1); track("update_quantity", { productId: l.productId, metadata: { quantity: l.quantity + 1 } }); }} className="grid h-full w-10 place-items-center" aria-label="Aumentar"><Plus className="size-4" /></button>
                      </div>
                      <p className="font-display text-lg font-bold text-navy-900">{l.unitPriceCents == null ? "Sob consulta" : formatPrice(l.unitPriceCents * l.quantity)}</p>
                    </div>
                    <input
                      value={l.notes ?? ""}
                      onChange={(e) => setLineNotes(l.productId, e.target.value)}
                      placeholder="Observação para este item (opcional)"
                      aria-label={`Observação para ${l.name}`}
                      className="mt-3 h-10 w-full rounded-lg border border-line px-3 text-sm focus:border-navy-900 focus:outline-none"
                    />
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <Link href="/produtos" className="mt-4 inline-block text-sm font-semibold text-navy-900 hover:underline">+ Continuar comprando</Link>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-xl font-bold">Resumo do pedido</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Itens</dt><dd className="font-medium">{count}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-semibold">Total estimado</dt><dd className="font-display text-2xl font-bold text-navy-900">{formatPrice(total)}</dd></div>
          </dl>
          {hasOnRequest ? <p className="mt-2 text-xs text-ink-soft">Itens com preço sob consulta não entram no total.</p> : null}

          <div className="mt-5 space-y-3">
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observações gerais (veículo, prazo, dúvidas)" aria-label="Observações do pedido" className="min-h-20 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm focus:border-navy-900 focus:outline-none" />
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 100))} placeholder="Seu nome (opcional)" aria-label="Seu nome" autoComplete="name" className="h-11 w-full rounded-xl border border-line px-3.5 text-sm focus:border-navy-900 focus:outline-none" />
            <input value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 20))} placeholder="Telefone (opcional)" aria-label="Telefone" autoComplete="tel" inputMode="tel" className="h-11 w-full rounded-xl border border-line px-3.5 text-sm focus:border-navy-900 focus:outline-none" />
            <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          </div>

          {error ? <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</p> : null}

          <button type="button" onClick={finalize} disabled={pending} className={buttonClasses("primary", "lg", "mt-5 hidden w-full lg:inline-flex")}>
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : <MessageCircle className="size-5" />} Finalizar pedido pelo WhatsApp
          </button>
          <p className="mt-4 flex gap-2 text-xs leading-relaxed text-ink-soft">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Não há pagamento no site. O pedido é registrado e enviado à nossa equipe, que confirma disponibilidade, frete e forma de pagamento pelo WhatsApp.
          </p>
        </div>
      </aside>

      {/* Barra fixa no celular */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur lg:hidden">
        <div className="mb-2 flex items-center justify-between px-1 text-sm"><span className="text-ink-soft">Total estimado</span><strong className="font-display text-lg text-navy-900">{formatPrice(total)}</strong></div>
        <button type="button" onClick={finalize} disabled={pending} className={buttonClasses("primary", "lg", "w-full")}>
          {pending ? <LoaderCircle className="size-5 animate-spin" /> : <MessageCircle className="size-5" />} Finalizar pedido pelo WhatsApp
        </button>
      </div>
    </div>
  );
}
