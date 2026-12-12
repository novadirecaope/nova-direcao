import { Cog, Settings2, Zap, Gauge, Droplets, Wrench, FlaskConical, Boxes, type LucideIcon } from "lucide-react";

const map: Record<string, LucideIcon> = {
  "caixas-de-direcao-hidraulica": Cog,
  "caixas-de-direcao-mecanica": Settings2,
  "caixas-de-direcao-eletrica": Zap,
  "bombas-de-direcao": Gauge,
  reservatorios: Droplets,
  "kits-e-reparos": Wrench,
  "oleos-hidraulicos": FlaskConical,
  "outros-componentes": Boxes,
};

export function categoryIcon(slug: string): LucideIcon {
  return map[slug] ?? Boxes;
}
