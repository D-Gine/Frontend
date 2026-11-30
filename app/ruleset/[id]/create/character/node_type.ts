import { type } from "@/components/TypedSetters/typed_setter.type";
import { toInterface } from "@/components/TypedSetters/to_interface";

export interface node {
  id?: string;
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
      comp_id: t.id,
      name: data.name ?? t.name ?? t.base ?? "Step",
      last: data.final === true,
      comp: {},
      next: null,
      component_types: [toInterface(t, t.name ?? t.base ?? "Value", t.id)],
    },
  };
}

export interface nodeList {
  [key: string]: node;
}
