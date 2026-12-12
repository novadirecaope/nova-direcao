/** Crescimento relativo. null quando não há base de comparação (anterior = 0 e atual > 0). */
export function growth(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

export function rate(part: number, whole: number) {
  return whole ? part / whole : 0;
}
