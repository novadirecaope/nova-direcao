import { cn } from "@/lib/utils";

/** Arte técnica exibida enquanto o produto não tem foto cadastrada. */
export function ProductPlaceholder({ className, label = "Foto em breve" }: { className?: string; label?: string }) {
  return (
    <div className={cn("bg-blueprint-light relative grid h-full w-full place-items-center bg-surface", className)}>
      <svg viewBox="0 0 120 120" className="w-2/5 text-navy-200" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
        <circle cx="60" cy="60" r="44" />
        <circle cx="60" cy="60" r="12" />
        <path d="M18 54c14-6 26-6 30 0M102 54c-14-6-26-6-30 0M60 72v30" strokeLinecap="round" />
        <path d="M60 40v-6M60 86v-4M40 60h-4M84 60h-4M46 46l-4-4M74 46l4-4" strokeLinecap="round" />
      </svg>
      <span className="absolute bottom-3 text-[11px] font-medium uppercase tracking-widest text-navy-300">{label}</span>
    </div>
  );
}
