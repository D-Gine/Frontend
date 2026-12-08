import { nodeList } from "./node_type";
import { submitCharacter } from "./submit";

// A value computed by the rules of the ruleset (modifiers, armor class...).
export type DerivedComponent = {
  name: string;
  value: unknown;
  // base type of the component, as the API describes it ({id, base, restrictions})
  type: unknown;
};

// Derived values by template id.
export type Derived = Record<string, DerivedComponent>;

// The derived values are computed by the API when the values of the steps are
// submitted. To show them while the character is still being created, the
// steps validated so far are saved as a draft, then the character is read back.
// Returns null when the draft could not be saved or read: the creation goes
// on without the preview.
export async function previewDerived(
  ruleset_id: string,
  character_id: string,
  character_name: string,
  validatedPath: string[],
  nodes: nodeList,
): Promise<Derived | null> {
  try {
    await submitCharacter(
      character_id,
      ruleset_id,
      character_name,
      validatedPath,
      nodes,
    );
    const resp = await fetch(`/api/${ruleset_id}/character/${character_id}`, {
      cache: "no-store",
    });
    if (!resp.ok) return null;
    const body = await resp.json();
    return (body?.components?.dynamic_components ?? {}) as Derived;
  } catch (e) {
    console.warn("preview of the derived values failed", e);
    return null;
  }
}
