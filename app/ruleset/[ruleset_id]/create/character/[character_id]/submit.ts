import { getNodeValue, nodeList } from "./node_type";

// The API answers errors as { error: "..." } or, for validation errors, as a
// map { node_id: message }.
function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.error === "string") return b.error;
    const messages = Object.values(b).filter((v) => typeof v === "string");
    if (messages.length > 0) return messages.join("\n");
  }
  return `Failed to create the character (HTTP ${status})`;
}

// Creates the character then submits the values of the nodes of the path.
export async function submitCharacter(
  character_id: string,
  ruleset_id: string,
  character_name: string,
  currentPath: string[],
  nodes: nodeList,
  description = "empty description",
): Promise<{ id: string }> {
  const node_values: Record<string, unknown> = {};
  for (const nid of currentPath) {
    const n = nodes[nid];
    if (n) node_values[nid] = getNodeValue(n);
  }

  const resp = await fetch(`/api/${ruleset_id}/character/${character_id}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: character_name, description: description, node_values }),
  });
  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(errorMessage(body, resp.status));
  return body as { id: string };
}
