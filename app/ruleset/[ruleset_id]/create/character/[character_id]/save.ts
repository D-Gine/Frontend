import { getNodeValue, nodeList } from "./node_type";

export const SAVE_COOLDOWN_MS = 2000;

export interface CharacterUpdateBody {
  name: string;
  description: string;
  node_values: Record<string, unknown>;
}

/** Extracts raw node_id -> node_value pairs for all nodes that have a value. */
export function buildNodeValues(nodes: nodeList): Record<string, unknown> {
  const node_values: Record<string, unknown> = {};
  for (const [nid, n] of Object.entries(nodes)) {
    const val = getNodeValue(n);
    if (val !== undefined) {
      node_values[nid] = val;
    }
  }
  return node_values;
}

/** Sends a PUT request to save the current character draft. */
export async function saveCharacter(
  ruleset_id: string,
  character_id: string,
  name: string,
  nodes: nodeList,
  description = "empty description",
): Promise<boolean> {
  const body: CharacterUpdateBody = {
    name,
    description,
    node_values: buildNodeValues(nodes),
  };

  try {
    const resp = await fetch(`/api/${ruleset_id}/character/${character_id}/save`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      console.warn(`Failed to auto-save character (HTTP ${resp.status})`);
      return false;
    }
    return true;
  } catch (e) {
    console.warn("Failed to auto-save character", e);
    return false;
  }
}

/**
 * Creates a leading+trailing throttled saver:
 * - Saves immediately if no cooldown timer is active, then starts a 2s timer.
 * - Ignores intermediate triggers during the 2s timer, marking state dirty.
 * - When the timer ends, if dirty, saves once more with the latest snapshot and
 *   starts a new 2s cooldown.
 */
export function createThrottledSaver<T>(
  saveFn: (snapshot: T) => void | Promise<unknown>,
  cooldownMs = SAVE_COOLDOWN_MS,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirty = false;
  let hasLatest = false;
  let latest: T;

  const trigger = (snapshot: T) => {
    latest = snapshot;
    hasLatest = true;

    if (timer !== null) {
      dirty = true;
      return;
    }

    dirty = false;
    void saveFn(latest);

    timer = setTimeout(() => {
      timer = null;
      if (dirty && hasLatest) {
        dirty = false;
        trigger(latest);
      }
    }, cooldownMs);
  };

  const cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    dirty = false;
  };

  return { trigger, cancel };
}
