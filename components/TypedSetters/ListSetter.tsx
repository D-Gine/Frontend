"use client";

import { useParams } from "next/navigation";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { useTypeValidation } from "./use_type_validation";

export default function ListSetter({
  setter,
  component,
  type_interface,
  components,
}: TypedSetter) {
  const { base, restrictions = {}, item } = type_interface;
  const name = type_interface.name ?? base;
  const params = useParams<{ ruleset_id: string }>();
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
  );

  // The item type is either already resolved (type_interface.item) or referenced
  // by id (restrictions.type) and fetched from the API.
  const itemTypeId: string | undefined =
    typeof restrictions.type === "string" ? restrictions.type : undefined;
  const { types, loading, error } = useTypes(
    item || !itemTypeId ? undefined : params?.ruleset_id,
    item || !itemTypeId ? {} : { item: itemTypeId },
  );
  const nested = item ?? types.item;

  const current: any[] = Array.isArray(component[name]) ? component[name] : [];
  // restrictions.max_length = fixed number of slots, otherwise the user adds
  // and removes items.
  const fixed: number | undefined = restrictions.max_length;
  const minLength: number = restrictions.min_length ?? 1;
  const count = fixed ?? Math.max(current.length, minLength, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  function updateAt(index: number, value: any) {
    const next = items.slice();
    next[index] = value;
    setter({ ...component, [name]: next });
  }
  function addItem() {
    setter({ ...component, [name]: [...items, undefined] });
  }
  function removeAt(index: number) {
    setter({ ...component, [name]: items.filter((_, i) => i !== index) });
  }

  if (!nested) {
    return (
      <p className="text-sm italic">
        {error ?? (loading ? "chargement…" : "Type des éléments inconnu")}
      </p>
    );
  }

  const Component = TypeComponents[nested.base];
  if (!Component) {
    return (
      <p className="text-sm italic">Type non supporté : {String(nested.base)}</p>
    );
  }

  const filled = items.filter((v) => v !== undefined && v !== "").length;
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="font-bold">
        {name}
        <span className="ml-2 italic opacity-70">
          ({filled}/{count})
        </span>
      </p>
      <ul className="flex flex-col gap-3">
        {items.map((value, i) => (
          <li
            key={`list-${name}-${i}-${count}`}
            className="flex items-center gap-3 rounded-sm border border-[rgba(100,80,45,0.3)] bg-[rgba(6,4,2,0.4)] p-3"
          >
            <span className="font-cinzel flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[rgba(160,120,48,0.5)] text-[11px] text-[#c9a35a]">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <Component
                component={{ [nested.name ?? nested.base]: value }}
                setter={(data: any) =>
                  updateAt(i, data[nested.name ?? nested.base])
                }
                type_interface={nested}
                components={components}
                skipValidation
              />
            </div>
            {fixed === undefined && count > minLength && (
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="px-2 text-[#c9a35a] hover:text-[#e8d5a3]"
                aria-label="remove item"
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
      {fixed === undefined && (
        <button
          type="button"
          onClick={addItem}
          className="ghost-btn self-start rounded-sm px-3 py-1 text-xs uppercase tracking-widest text-[#8b7045]"
        >
          + add item
        </button>
      )}
      {validationError && (
        <span className="text-xs italic text-red-400">{validationError}</span>
      )}
    </div>
  );
}
