"use client";

import { useParams } from "next/navigation";
import { getListLayout } from "./lists";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { withOverrides } from "./overrides";
import { useTypeValidation } from "./use_type_validation";
import "./setters.css";

const hasValue = (v: unknown) => v !== undefined && v !== null && v !== "";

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

  // The item type is either already resolved (type_interface.item) or
  // referenced by id (restrictions.type) and fetched from the API.
  const itemTypeId: string | undefined =
    typeof restrictions.type === "string" ? restrictions.type : undefined;
  const { types, loading, error } = useTypes(
    item || !itemTypeId ? undefined : params?.ruleset_id,
    item || !itemTypeId ? {} : { item: itemTypeId },
  );
  const nested = item ?? types.item;

  // restrictions.max_length = fixed number of slots, otherwise the player adds
  // and removes items.
  const fixed: number | undefined = restrictions.max_length;
  const minLength: number = restrictions.min_length ?? 1;
  const current: unknown[] = Array.isArray(component[name]) ? component[name] : [];
  const count: number = fixed ?? Math.max(current.length, minLength, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  if (!nested) {
    return (
      <p className="ts-note">
        {error ?? (loading ? "chargement…" : "Type des éléments inconnu")}
      </p>
    );
  }

  const Component = TypeComponents[nested.base];
  if (!Component) {
    return <p className="ts-note">Type non supporté : {String(nested.base)}</p>;
  }
  const itemName = nested.name ?? nested.base;

  const itemInterface = withOverrides(
    restrictions.item_display
      ? { ...nested, restrictions: { ...nested.restrictions, display: restrictions.item_display } }
      : nested,
    restrictions,
  );

  const updateAt = (index: number, value: unknown) => {
    const next = items.slice();
    next[index] = value;
    setter({ ...component, [name]: next });
  };

  const renderItem = (value: unknown, index: number) => (
    <Component
      component={{ [itemName]: value }}
      setter={(data: Record<string, unknown>) => updateAt(index, data[itemName])}
      type_interface={itemInterface}
      components={components}
      skipValidation
    />
  );

  // Lists without a fixed size (no max_length) can grow and shrink.
  const variable = fixed === undefined;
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

  const error_text = validationError && (
    <p className="ts-note ts-note--error" role="alert">
      {validationError}
    </p>
  );

  if (count === 1) {
    return (
      <>
        {renderItem(items[0], 0)}
        {controls}
        {error_text}
      </>
    );
  }

  const Layout = getListLayout(restrictions.display);
  return (
    <>
      <Layout
        name={name}
        items={items}
        filled={items.filter(hasValue).length}
        renderItem={renderItem}
      />
      {controls}
      {error_text}
    </>
  );
}
