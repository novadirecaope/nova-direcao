import { ShieldCheck, BadgeCheck, LayoutGrid, Headset } from "lucide-react";
import { SectionHeading } from "@/components/site/section-heading";
import { Reveal } from "@/components/site/reveal";

const items = [
  { icon: BadgeCheck, title: "Qualidade", text: "Peças selecionadas e testadas para garantir o desempenho do sistema de direção." },
  { icon: ShieldCheck, title: "Garantia", text: "Produtos com garantia e política de trocas clara, com suporte da nossa equipe." },
  { icon: LayoutGrid, title: "Variedade", text: "Caixas hidráulicas, mecânicas e elétricas, bombas, reservatórios, kits e óleos." },
  { icon: Headset, title: "Atendimento especializado", text: "Especialistas que entendem de direção e ajudam a encontrar a peça certa." },
];

export function DifferentialsSection() {
  return (
    <section className="bg-surface py-20 sm:py-24">
      <div className="container-site">
        <SectionHeading eyebrow="Por que a Nova Direção" title="Especialização que faz diferença na oficina e na estrada" align="center" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <Reveal key={it.title} delay={i * 0.06} className="group rounded-2xl border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
              <span className="grid size-12 place-items-center rounded-xl bg-brand-red-soft text-brand-red-dark transition-colors group-hover:bg-brand-red group-hover:text-white">
                <it.icon className="size-6" />
              </span>
              <h3 className="mt-5 font-sans text-lg font-semibold">{it.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{it.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
