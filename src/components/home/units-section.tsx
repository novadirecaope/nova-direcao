import { MapPin, Clock, Phone, ExternalLink, Factory, Store } from "lucide-react";
import { SectionHeading } from "@/components/site/section-heading";
import { Reveal } from "@/components/site/reveal";

type Unit = { id: string; name: string; kind: string; address: string | null; district: string | null; city: string; state: string; zipCode: string | null; phone: string | null; hours: string | null; mapUrl: string | null };

export function UnitsSection({ units }: { units: Unit[] }) {
  return (
    <section id="unidades" className="scroll-mt-24 bg-white py-20 sm:py-24">
      <div className="container-site">
        <SectionHeading eyebrow="Nossas unidades" title="De São Paulo a Pernambuco, atendendo todo o Brasil" />
        <div className="grid gap-5 md:grid-cols-2">
          {units.map((u, i) => {
            const Icon = u.kind === "FABRICA" ? Factory : Store;
            const query = [u.address, u.district, u.city, u.state].filter(Boolean).join(", ");
            const map = u.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
            return (
              <Reveal key={u.id} delay={i * 0.08} className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <div className="absolute right-0 top-0 h-full w-1 bg-brand-red" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-brand-red-dark">{u.name}</p>
                    <h3 className="mt-2 text-2xl font-bold italic">{u.city} / {u.state}</h3>
                  </div>
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy-900 text-white"><Icon className="size-6" /></span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-ink-soft">
                  <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-navy-400" />{[u.address, u.district, u.zipCode].filter(Boolean).join(" · ") || `${u.district ? `${u.district}, ` : ""}${u.city} / ${u.state}`}</li>
                  {u.hours ? <li className="flex gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-navy-400" />{u.hours}</li> : null}
                  {u.phone ? <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-navy-400" />{u.phone}</li> : null}
                </ul>
                <a href={map} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-navy-900 hover:text-brand-red-dark">
                  Ver no mapa <ExternalLink className="size-3.5" />
                </a>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
