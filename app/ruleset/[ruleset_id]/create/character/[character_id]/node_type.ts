import { type } from "@/components/TypedSetters/typed_setter.type";

export interface node {
  id?: string;
  type_id: string;
  comp_id: string;
  name: string;
  last: boolean;
  next: string | null;
  // eslint-disable-next-line
  comp: { [key: string]: any };
  component_types: type[];
}

export function adaptNode(res: any): { id: string; node: node } | null {
  // first_node returns the node directly, get_next_node wraps it in "next"
  const data = res?.next ?? res;
  if (!data?.node_id) return null; // no next node -> end of the tree

  const t = data.type ?? {};

  return {
    id: data.node_id,
    node: {
      type_id: t.type_id,
      comp_id: data.template_id,
      name: data.name ?? t.name ?? t.base ?? "Step",
      last: data.final === true,
      comp: {},
      next: null,
      component_types: [{ ...t, name: t.name ?? t.base ?? "Value" }],
    },
  };
}

// Value of a node: the value of its type when it has a single one, otherwise
// the whole component. This is what the API expects in node_values.
export function getNodeValue(n: node) {
  const types = n.component_types ?? [];
  return types.length === 1
    ? n.comp[types[0].name ?? types[0].base ?? "Value"]
    : n.comp;
}

// Populates a node's comp from a raw component value (inverse of getNodeValue).
export function fillNodeValue(n: node, val: unknown): node {
  if (val === undefined || val === null) return n;
  const types = n.component_types ?? [];
  if (types.length === 1) {
    const key = types[0].name ?? types[0].base ?? "Value";
    return { ...n, comp: { [key]: val } };
  }
  return {
    ...n,
    comp: val && typeof val === "object" ? (val as Record<string, any>) : {},
  };
}

// Converts a nodeList into a ComponentMap ({ [comp_id]: value }) expected by
// the type validation API.
export function nodesToComponentMap(nodes: nodeList): Record<string, unknown> {
  const components: Record<string, unknown> = {};
  for (const n of Object.values(nodes)) {
    const val = getNodeValue(n);
    if (val !== undefined) {
      components[n.comp_id] = val;
    }
  }
  return components;
}

export interface nodeList {
  [key: string]: node;
}
