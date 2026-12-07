"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { getListLayout } from "./lists";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { withOverrides } from "./overrides";
import { asValues, resolveDependency, takenElsewhere } from "./dependent_choices";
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

  // The number of slots and the possible options can depend on another step
  // (e.g. the skills offered by the chosen class).
  const dependency = resolveDependency(restrictions, components);
  const taken = takenElsewhere(restrictions, components);

  // Fixed number of slots: given by the dependency, else by min_length ===
  // max_length, otherwise the player adds and removes items.
  const fixed: number | undefined = dependency?.count ?? restrictions.max_length;
  const minLength: number = restrictions.min_length ?? 1;
  const current: unknown[] = Array.isArray(component[name]) ? component[name] : [];
  const count: number = fixed ?? Math.max(current.length, minLength, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  // The required number changed (e.g. another class): drop the extra values.
  const dependentCount = dependency?.count;
  useEffect(() => {
    if (dependentCount !== undefined && current.length > dependentCount) {
      setter({ ...component, [name]: current.slice(0, dependentCount) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependentCount, current.length]);

  if (fixed === 0) {
    return <p className="ts-note">Rien à choisir ici.</p>;
  }

  if (dependency?.waiting) {
    return <p className="ts-note">Choisis d'abord l'étape dont dépend cette liste.</p>;
  }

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

  const renderItem = (value: unknown, index: number) => {
    // Options already taken by the other fields (or other steps) are hidden.
    const exclude = [
      ...taken,
      ...(restrictions.unique ? items.flatMap((v, i) => (i === index ? [] : asValues(v))) : []),
    ];
    const slotInterface: typeof itemInterface = {
      ...itemInterface,
      restrictions: {
        ...itemInterface.restrictions,
        ...(dependency?.from && { only: dependency.from }),
        ...(exclude.length > 0 && { exclude }),
      },
    };
    return (
    <Component
      component={{ [itemName]: value }}
      setter={(data: Record<string, unknown>) => updateAt(index, data[itemName])}
      type_interface={slotInterface}
      components={components}
      skipValidation
    />
    );
  };

  // Lists without a fixed size (no max_length) can grow and shrink.
  const variable = fixed === undefined;
  const canAdd = dependency?.max === undefined || items.length < dependency.max;
  const controls = variable ? (
    <div className="ts-list-actions" style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
      {canAdd && (
        <button
          type="button"
          onClick={() => setter({ ...component, [name]: [...items, undefined] })}
        >
          + Ajouter
        </button>
      )}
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
