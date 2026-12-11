"use client";
import CharacterCreation from "../../create/character/[character_id]/page";
import { SheetModeContext } from "../../create/character/[character_id]/sheet_mode";

// A forged character: the sheet of the creation, with the saved values and nothing to fill.
export default function CharacterSheet({
  params,
}: {
  params: Promise<{ ruleset_id: string; character_id: string }>;
}) {
  return (
    <SheetModeContext.Provider value="view">
      <CharacterCreation params={params} />
    </SheetModeContext.Provider>
  );
}
