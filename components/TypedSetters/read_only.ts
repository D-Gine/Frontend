import { createContext } from "react";

// Inside, the setters only show what was chosen: nothing can be picked, added or
// generated, but the texts (spells, features...) can still be read.
export const ReadOnlyContext = createContext(false);
