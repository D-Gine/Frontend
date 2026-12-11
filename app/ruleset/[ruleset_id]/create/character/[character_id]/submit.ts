import { getNodeValue, nodeList } from "./node_type";

export class SubmitError extends Error {
  constructor(
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

function fieldErrors(body: unknown): Record<string, string> {
  if (!body || typeof body !== "object") return {};
  const b = body as Record<string, unknown>;
  if (typeof b.error === "string") return {};
  return Object.fromEntries(
    Object.entries(b).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.error === "string") return b.error;
    const messages = Object.values(b).filter((v) => typeof v === "string");
    if (messages.length > 0) return messages.join("\n");
  }
  return `Failed to create the character (HTTP ${status})`;
}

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
    body: JSON.stringify({ name: character_name, description, node_values }),
  });
  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new SubmitError(errorMessage(body, resp.status), fieldErrors(body));
  return body as { id: string };
}