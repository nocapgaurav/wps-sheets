"use client";

import { createContext, useContext, useMemo, useState } from "react";

interface SearchState {
  query: string;
  setQuery: (q: string) => void;
}

const SearchCtx = createContext<SearchState | null>(null);

/** In-memory search scope shared across the dashboard chrome (TopBar ↔ file lists). */
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const value = useMemo(() => ({ query, setQuery }), [query]);
  return <SearchCtx.Provider value={value}>{children}</SearchCtx.Provider>;
}

export function useSearch(): SearchState {
  const ctx = useContext(SearchCtx);
  if (!ctx) {
    // Used outside the dashboard layout — degrade to a no-op so file tables
    // can be rendered standalone (e.g. in a showcase) without crashing.
    return { query: "", setQuery: () => {} };
  }
  return ctx;
}
