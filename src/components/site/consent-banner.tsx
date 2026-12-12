"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Cookie } from "lucide-react";
import { readConsent, saveConsent } from "@/features/analytics/consent";

export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const c = readConsent();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- consentimento só existe no navegador
    if (!c) setOpen(true);
    else { setAnalytics(c.analytics); setMarketing(c.marketing); }
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("[data-open-consent]")) { setCustom(true); setOpen(true); }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  function decide(a: boolean, m: boolean) {
    saveConsent({ analytics: a, marketing: m });
    setAnalytics(a);
    setMarketing(m);
    setOpen(false);
    setCustom(false);
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-label="Preferências de cookies"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-2xl rounded-2xl border border-line bg-white p-5 shadow-[0_20px_60px_-20px_rgb(2_38_70/0.45)] sm:bottom-5 sm:p-6"
        >
          <div className="flex gap-3">
            <Cookie className="mt-0.5 size-6 shrink-0 text-navy-900" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-navy-900">Sua privacidade</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Usamos cookies necessários para o carrinho funcionar. Com sua permissão, também medimos o uso do site de forma anônima para melhorar o catálogo. <Link href="/privacidade" className="font-medium text-navy-900 underline">Saiba mais</Link>.
              </p>
              {custom ? (
                <div className="mt-4 space-y-3 rounded-xl bg-surface p-4 text-sm">
                  <label className="flex items-start gap-3"><input type="checkbox" checked disabled className="mt-0.5 size-4" /><span><strong className="block text-navy-900">Necessários</strong><span className="text-ink-soft">Carrinho e esta escolha. Sempre ativos.</span></span></label>
                  <label className="flex items-start gap-3"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-0.5 size-4 accent-navy-900" /><span><strong className="block text-navy-900">Análise</strong><span className="text-ink-soft">Páginas e produtos visitados, de forma anônima.</span></span></label>
                  <label className="flex items-start gap-3"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 size-4 accent-navy-900" /><span><strong className="block text-navy-900">Marketing</strong><span className="text-ink-soft">Ferramentas do Google (Analytics/Tag Manager), quando configuradas.</span></span></label>
                </div>
              ) : null}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {custom ? (
                  <button type="button" onClick={() => decide(analytics, marketing)} className="h-11 rounded-xl bg-cta px-5 text-sm font-semibold text-white hover:bg-cta-hover">Salvar preferências</button>
                ) : (
                  <button type="button" onClick={() => decide(true, true)} className="h-11 rounded-xl bg-cta px-5 text-sm font-semibold text-white hover:bg-cta-hover">Aceitar todos</button>
                )}
                <button type="button" onClick={() => decide(false, false)} className="h-11 rounded-xl border border-line px-5 text-sm font-semibold text-navy-900 hover:bg-surface">Recusar opcionais</button>
                {!custom ? <button type="button" onClick={() => setCustom(true)} className="h-11 px-3 text-sm font-medium text-ink-soft underline-offset-4 hover:underline">Personalizar</button> : null}
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
