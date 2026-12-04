import { getNodeValue, nodeList } from "./node_type";

// The API answers {} for a valid node, { node_id: message } for an invalid one
// and { error: message } when it could not check.
function messageOf(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const messages = Object.values(body as Record<string, unknown>).filter(
      (v): v is string => typeof v === "string",
    );
    if (messages.length > 0) return messages.join("\n");
  }
  return `The step could not be checked (HTTP ${status})`;
}

// Checks the value of a step with the rules of the ruleset. The values of the
// previous steps are sent too: some rules depend on them (hp on the stats...).
// Returns null when the step is valid, the reason otherwise.
export async function validateNode(
  ruleset_id: string,
  nodeId: string,
  nodes: nodeList,
  currentPath: string[],
  // validated steps outside of the path whose values some rules need
  extraNodeIds: string[] = [],
): Promise<string | null> {
  const node_values: Record<string, unknown> = {};
  for (const nid of currentPath.slice(0, currentPath.indexOf(nodeId) + 1)) {
    if (nodes[nid]) node_values[nid] = getNodeValue(nodes[nid]);
  }
  for (const nid of extraNodeIds) {
    if (nodes[nid]) node_values[nid] = getNodeValue(nodes[nid]);
  }
  try {
    const resp = await fetch(`/api/${ruleset_id}/node/${nodeId}/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ node_values }),
    });
    const body = await resp.json().catch(() => ({}));
    if (resp.ok) return null;
    return messageOf(body, resp.status);
  } catch {
    return "Network error";
  }
}
