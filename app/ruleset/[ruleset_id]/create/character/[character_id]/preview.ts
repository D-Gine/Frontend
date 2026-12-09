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

// Map of component_id -> raw component value from static_components.
export type StaticValueMap = Record<string, unknown>;

export interface LoadedCharacter {
  staticValues: StaticValueMap;
  dynamicComponents: Derived;
}

/** Extracts component_id -> value from EntityComponents.static_components. */
export function extractStaticValues(raw: unknown): StaticValueMap {
  if (!raw || typeof raw !== "object") return {};
  const result: StaticValueMap = {};
  for (const [cid, entry] of Object.entries(raw as Record<string, unknown>)) {
    const val =
      entry && typeof entry === "object" && "value" in entry
        ? (entry as { value: unknown }).value
        : entry;
    if (val !== undefined && val !== null) {
      result[cid] = val;
    }
  }
  return result;
}

/** Reads the character entity (static_components + dynamic_components) from the API. */
export async function readCharacter(
  ruleset_id: string,
  character_id: string,
): Promise<LoadedCharacter | null> {
  try {
    const resp = await fetch(`/api/${ruleset_id}/character/${character_id}`, {
      cache: "no-store",
    });
    if (!resp.ok) return null;
    const body = await resp.json();
    return {
      staticValues: extractStaticValues(body?.components?.static_components),
      dynamicComponents: (body?.components?.dynamic_components ?? {}) as Derived,
    };
  } catch {
    return null;
  }
}

// What the API computed for a character, read back from its saved draft.
// Returns null when the character cannot be read (not saved yet, unknown...).
export async function readDerived(
  ruleset_id: string,
  character_id: string,
): Promise<Derived | null> {
  const loaded = await readCharacter(ruleset_id, character_id);
  return loaded ? loaded.dynamicComponents : null;
}

export type Preview = { derived: Derived } | { error: string };

// The derived values are computed by the API when the values of the steps are
// submitted. To show them while the character is still being created, the
// steps validated so far are saved as a draft, then the character is read back.
// A failed attempt is retried once; if it still fails, the reason is returned
// so that the sheet can say why nothing is computed.
export async function previewDerived(
  ruleset_id: string,
  character_id: string,
  character_name: string,
  validatedPath: string[],
  nodes: nodeList,
): Promise<Preview> {
  let error = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await submitCharacter(
        character_id,
        ruleset_id,
        character_name,
        validatedPath,
        nodes,
      );
      const derived = await readDerived(ruleset_id, character_id);
      if (derived) return { derived };
      error = "the character could not be read back";
    } catch (e) {
      console.warn("preview of the derived values failed", e);
      error = e instanceof Error ? e.message : "the draft could not be saved";
    }
  }
  return { error };
}
