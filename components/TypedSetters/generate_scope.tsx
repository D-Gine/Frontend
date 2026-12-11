"use client";

import { createContext, ReactNode, useContext } from "react";

// A setter that holds other setters (dictionary, list) has its own generate
// button, which fills everything inside it: the buttons of what it holds are
// hidden, so a step shows one button and not one per nested field.
const NestedContext = createContext(false);

export const useInsideGenerate = () => useContext(NestedContext);

export function NestedGenerate({ children }: { children: ReactNode }) {
  return <NestedContext.Provider value={true}>{children}</NestedContext.Provider>;
}
