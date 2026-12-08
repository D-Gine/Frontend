"use client";

import { useParams } from "next/navigation";
import { getListLayout } from "./lists";
import { toInterface } from "./to_interface";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { withOverrides } from "./overrides";
import { useRulesetId } from "./ruleset_id";
import "./setters.css";

const hasValue = (v: unknown) => v !== undefined && v !== null && v !== "";

export default function ListSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  const rulesetId = useRulesetId();
  const itemTypeId: string | undefined =
    typeof metadata.item_type === "string" ? metadata.item_type : undefined;
  const fetchItem = !metadata.nested && !!itemTypeId;
  const { types, loading, error } = useTypes(
    metadata.nested || !itemTypeId ? undefined : rulesetId,
    metadata.nested || !itemTypeId ? {} : { item: itemTypeId },
  );

  const itemType = types.item;
  const nested =
    metadata.nested ??
    (itemType ? toInterface(itemType, itemType.name ?? itemType.base, itemType.id) : undefined);

  const current: unknown[] = Array.isArray(component[name]) ? component[name] : [];
  const count: number = metadata.size ?? Math.max(current.length, metadata.min_length ?? 1, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  if (!nested) {
    return (
      <p className="ts-note">
        {error ?? (loading ? "chargement…" : "Type des éléments inconnu")}
      </p>
    );
  }

  const Component = TypeComponents[nested.type];
  if (!Component) {
    return <p className="ts-note">Type non supporté : {String(nested.type)}</p>;
  }

  const itemInterface = withOverrides(
  metadata.item_display
    ? { ...nested, metadata: { ...nested.metadata, display: metadata.item_display } }
    : nested,
  metadata,
  );

  const updateAt = (index: number, value: unknown) => {
    const next = items.slice();
    next[index] = value;
    setter({ ...component, [name]: next });
  };

  const renderItem = (value: unknown, index: number) => (
    <Component
      component={{ [nested.name]: value }}
      setter={(data: Record<string, unknown>) => updateAt(index, data[nested.name])}
      type_interface={itemInterface}
    />
  );

  // Lists without a fixed size (no max_length) can grow and shrink.
  const variable = metadata.size === undefined;
  const minLength: number = metadata.min_length ?? 1;
  const controls = variable ? (
    <div className="ts-list-actions" style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
      <button
        type="button"
        onClick={() => setter({ ...component, [name]: [...items, undefined] })}
      >
        + Ajouter
      </button>
      {items.length > minLength && (
        <button
          type="button"
          onClick={() => setter({ ...component, [name]: items.slice(0, -1) })}
        >
          − Retirer le dernier
        </button>
      )}
    </div>
  ) : null;

  if (count === 1) {
    return (
      <>
        {renderItem(items[0], 0)}
        {controls}
      </>
    );
  }

  const Layout = getListLayout(metadata.display);
  return (
    <>
      <Layout
        name={name}
        items={items}
        filled={items.filter(hasValue).length}
        renderItem={renderItem}
      />
      {controls}
    </>
  );
}
