import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function SectionHeading({
  eyebrow,
  title,
  text,
  align = "left",
  dark,
  action,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  dark?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-5 sm:mb-12", align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between")}>
      <Reveal className={cn("max-w-2xl", align === "center" && "flex flex-col items-center")}>
        <p className={cn("eyebrow", dark && "eyebrow-light")}>{eyebrow}</p>
        <h2 className={cn("mt-4 text-3xl font-bold leading-tight sm:text-4xl", dark && "text-white")}>{title}</h2>
        {text ? <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-white/70" : "text-ink-soft")}>{text}</p> : null}
      </Reveal>
      {action ? <Reveal delay={0.1}>{action}</Reveal> : null}
    </div>
  );
}
