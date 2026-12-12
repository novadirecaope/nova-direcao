/** Funil em barras horizontais: cada etapa mostra o total, a taxa sobre a etapa anterior e sobre o início. */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = steps[0]?.value || 0;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        const stepRate = prev ? s.value / prev : null;
        const overall = top ? s.value / top : 0;
        const last = i === steps.length - 1;
        return (
          <li key={s.label}>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-medium text-ink">
                <span className="mr-2 text-xs text-ink-soft">{i + 1}.</span>
                {s.label}
              </span>
              <span className="tabular-nums">
                <span className="font-bold text-ink">{s.value.toLocaleString("pt-BR")}</span>
                {stepRate !== null ? (
                  <span className="ml-2 text-xs text-ink-soft">
                    {(stepRate * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% da etapa anterior
                  </span>
                ) : null}
              </span>
            </div>
            <div className="h-7 rounded-md bg-surface">
              <div
                className="flex h-7 items-center rounded-md px-2 text-xs font-semibold text-white"
                style={{ width: `${Math.max(overall * 100, top ? 1.5 : 0)}%`, background: last ? "#16a34a" : "#1f5fa8" }}
              >
                {overall >= 0.12 ? `${(overall * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
