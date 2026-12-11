import { createContext } from "react";

// The sheet is the same page for the creation and for a forged character:
// "view" shows the saved character, without any of the steps to fill.
export type SheetMode = "create" | "view";

export const SheetModeContext = createContext<SheetMode>("create");
