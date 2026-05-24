import React, { createContext, useContext, useState } from "react";

interface Ingredient {
  name:          string;
  severity:      string;
  comedogenicity: number | null;
  irritancy:     number | null;
  is_allergen:   boolean;
  good_for:      string[];
  bad_for:       string[];
  function:      string;
}

interface ScoreData {
  score:       number;
  status:      string;
  problematic: Ingredient[];
  positive:    Ingredient[];
}

interface ScanResult {
  analysis_id: number;
  ingredients: Ingredient[];
  score:       ScoreData;
  inci_list:   string[];
  product:     { name?: string; brand?: string; categories?: string };
}

interface ScanCtx {
  result: ScanResult | null;
  setResult: (r: ScanResult | null) => void;
}

const Ctx = createContext<ScanCtx>({} as ScanCtx);
export const useScan = () => useContext(Ctx);

export function ScanProvider({ children }: { children: React.ReactNode }) {
  const [result, setResult] = useState<ScanResult | null>(null);
  return (
    <Ctx.Provider value={{ result, setResult }}>
      {children}
    </Ctx.Provider>
  );
}