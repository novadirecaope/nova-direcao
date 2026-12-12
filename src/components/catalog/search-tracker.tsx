"use client";

import { useEffect } from "react";
import { track } from "@/features/analytics/client";

export function SearchTracker({ term, results }: { term: string; results: number }) {
  useEffect(() => {
    track("search", { searchTerm: term, metadata: { results } });
  }, [term, results]);
  return null;
}
