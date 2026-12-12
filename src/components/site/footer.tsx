import Link from "next/link";
import { MapPin, MessageCircle, Globe } from "lucide-react";
import { InstagramIcon as Instagram } from "./icons";
import { Logo } from "./logo";

type Unit = { id: string; name: string; address: string | null; district: string | null; city: string; state: string; phone: string | null };

export function SiteFooter({
  categories,
  units,
  whatsappHref,
  whatsappDisplay,
  instagramUrl,
  instagramHandle,
  siteUrl,
}: {
  categories: { name: string; slug: string }[];
  units: Unit[];
  whatsappHref: string;
  whatsappDisplay: string;
  instagramUrl: string;
  instagramHandle: string;
  siteUrl: string;
}) {
  return (
    <footer className="on-dark relative overflow-hidden bg-navy-950 text-white">
      <div className="bg-diagonals pointer-events-none absolute inset-0" aria-hidden />
      <div className="container-site relative grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr] lg:py-16">
        <div>
          <div className="inline-block rounded-xl bg-navy-900 p-2">
            <Logo className="h-16" />
          </div>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/65">
            Especialistas em direção automotiva há mais de 20 anos. Atendemos oficinas, distribuidores, lojistas e
            consumidores em <strong className="text-white">todo o território nacional</strong>.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-white">Institucional</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li><Link className="hover:text-white" href="/sobre">Sobre a Nova Direção</Link></li>
            <li><Link className="hover:text-white" href="/produtos">Catálogo de produtos</Link></li>
            <li><Link className="hover:text-white" href="/politica-de-trocas-e-garantia">Política de Trocas e Garantia</Link></li>
            <li><Link className="hover:text-white" href="/privacidade">Privacidade e cookies</Link></li>
            <li><button type="button" data-open-consent className="hover:text-white">Preferências de cookies</button></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-white">Categorias</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            {categories.map((c) => (
              <li key={c.slug}><Link className="hover:text-white" href={`/categorias/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-white">Contato e unidades</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            <li>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" data-track-source="rodape" className="flex items-center gap-2.5 hover:text-white">
                <MessageCircle className="size-4 text-brand-red" /> WhatsApp {whatsappDisplay}
              </a>
            </li>
            {instagramUrl ? (
              <li>
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-white">
                  <Instagram className="size-4 text-brand-red" /> {instagramHandle || "Instagram"}
                </a>
              </li>
            ) : null}
            {siteUrl ? (
              <li className="flex items-center gap-2.5"><Globe className="size-4 text-brand-red" /> {siteUrl.replace(/^https?:\/\//, "")}</li>
            ) : null}
            {units.map((u) => (
              <li key={u.id} className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-red" />
                <span>
                  <strong className="block font-semibold uppercase tracking-wide text-white">{u.name} — {u.city} / {u.state}</strong>
                  {[u.address, u.district].filter(Boolean).join(", ")}
                  {u.phone ? <span className="block">{u.phone}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Nova Direção. Todos os direitos reservados.</p>
          <p>Atendimento em todo o Brasil</p>
        </div>
      </div>
    </footer>
  );
}
