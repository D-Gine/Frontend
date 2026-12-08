"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { X } from "lucide-react";
import { getListLayout } from "./lists";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { withOverrides } from "./overrides";
import { useRulesetId } from "./ruleset_id";
import { asValues, resolveDependency, takenElsewhere } from "./dependent_choices";
import { useTypeValidation } from "./use_type_validation";
import GenerateButton from "./GenerateButton";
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

  const itemTypeId: string | undefined =
    typeof restrictions.type === "string" ? restrictions.type : undefined;
  const { types, loading, error } = useTypes(
    item || !itemTypeId ? undefined : params?.ruleset_id,
    item || !itemTypeId ? {} : { item: itemTypeId },
  );
  const nested = item ?? types.item;

  const dependency = resolveDependency(restrictions, components);
  const taken = takenElsewhere(restrictions, components);

  const fixed: number | undefined = dependency?.count;
  const maxLength: number | undefined = dependency?.max ?? restrictions.max_length;
  const minLength: number = restrictions.min_length ?? 1;
  const current: unknown[] = Array.isArray(component[name]) ? component[name] : [];
  const count: number = fixed ?? Math.max(current.length, minLength, 1);
  const items = Array.from({ length: count }, (_, i) => current[i]);

  const dependentCount = dependency?.count;
  useEffect(() => {
    if (dependentCount !== undefined && current.length > dependentCount) {
      setter({ ...component, [name]: current.slice(0, dependentCount) });
    }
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
    const removeAt = (idx: number) => {
      setter({
        ...component,
        [name]: items.filter((_, i) => i !== idx),
      });
    };

    const element = (
      <Component
        component={{ [itemName]: value }}
        setter={(data: Record<string, unknown>) => updateAt(index, data[itemName])}
        type_interface={slotInterface}
        components={components}
        skipValidation
      />
    );

    if (!variable || items.length <= minLength) {
      return element;
    }

    return (
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
        <div style={{ flex: 1, minWidth: 0 }}>{element}</div>
        <button
          type="button"
          className="ts-icon-btn"
          aria-label={`Supprimer l'élément ${index + 1}`}
          onClick={() => removeAt(index)}
        >
          <X size={18} aria-hidden />
        </button>
      </div>
    );
  };

  const variable = fixed === undefined;
  const canAdd = maxLength === undefined || items.length < maxLength;
  const controls =
    variable && canAdd ? (
      <div className="ts-list-actions" style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
        <button
          type="button"
          onClick={() => setter({ ...component, [name]: [...items, undefined] })}
        >
          + Ajouter
        </button>
      </div>
    ) : null;

  const error_text = validationError && (
    <p className="ts-note ts-note--error" role="alert">
      {validationError}
    </p>
  );

  // if (count === 1) {
  //   return (
  //     <>
  //       <GenerateButton
  //         typeId={type_interface.type_id}
  //         components={components}
  //         onGenerated={(value) => setter({ ...component, [name]: value })}
  //       />
  //       {renderItem(items[0], 0)}
  //       {controls}
  //       {error_text}
  //     </>
  //   );
  // }

  const Layout = getListLayout(restrictions.display);
  return (
    <>
      <GenerateButton
        typeId={type_interface.type_id}
        components={components}
        onGenerated={(value) => setter({ ...component, [name]: value })}
      />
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
