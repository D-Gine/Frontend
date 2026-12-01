/* eslint-disable @typescript-eslint/no-explicit-any */
import { type } from "./typed_setter.type";

// Converts an API type ({base, restrictions, options?, item?}) into the
// {type, metadata} shape the TypedSetters components expect.
// metadata contains the restrictions (min, max, tags, interface, ...) and:
//   - type: the base type ("number" becomes "int")
//   - list: size (fixed number of slots), item_type (id of the item type) and
//     nested (resolved item type, only if the API provided it)
export function toInterface(t: any, name: string, template_id: string): type {
  const r = t?.restrictions ?? {};
  const metadata: { [key: string]: any } = {
    ...r,
    type: t?.base === "number" ? "int" : t?.base,
  };

  if (t?.base === "enum") {
    if (Array.isArray(t.options)) metadata.possible_values = t.options;
  }
  if (t?.base === "list") {
    if (r.max_length) metadata.size = r.max_length;
    if (typeof r.type === "string") metadata.item_type = r.type;
    if (t.item) {
      metadata.nested = toInterface(t.item, t.item.base ?? "item", t.item.id);
    }
  }

  return { template_id, name, type: t?.base, metadata };
}
