import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Logomarca oficial, sem alterações. O arquivo tem fundo azul-marinho (#022646),
 * por isso é exibido como um selo com cantos arredondados sobre fundos claros.
 * Quando a empresa enviar a versão SVG/transparente, basta trocar o arquivo em /public/brand.
 */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Link href="/" aria-label="Nova Direção — página inicial" className={cn("block shrink-0 overflow-hidden rounded-xl shadow-[0_6px_16px_-8px_rgb(2_38_70/0.5)]", className)}>
      <Image
        src="/brand/logo-nova-direcao.webp"
        alt="Nova Direção — Especialistas em direção automotiva"
        width={1125}
        height={603}
        priority={priority}
        className="h-full w-auto"
        sizes="200px"
      />
    </Link>
  );
}
