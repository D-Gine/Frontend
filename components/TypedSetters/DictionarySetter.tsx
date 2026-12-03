"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toInterface } from "./to_interface";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import { withOverrides } from "./overrides";
import "./setters.css";

type Row = { key: string; value: string };

function InterfaceDictionary({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  const params = useParams<{ id?: string; ruleset_id?: string }>();
  const rulesetId = params?.ruleset_id ?? params?.id;
  const fields: Record<string, string> = metadata.interface;
  const { types, loading, error } = useTypes(rulesetId, fields);

  console.log("type_interface", type_interface)
  console.log(types, loading, error)
  const current = component[name];
  const value: Record<string, unknown> = current && typeof current === "object" ? current : {};

  function setField(field: string, fieldValue: unknown) {
    const next = { ...value };
    if (fieldValue === undefined) delete next[field];
    else next[field] = fieldValue;
    setter({ ...component, [name]: next });
  }

  return (
    <div className={metadata.display === "grid" ? "ts-dict ts-dict--grid" : "ts-dict"}>
      {loading && <p className="ts-note">chargement…</p>}
      {error && (
        <p className="ts-note ts-note--error" role="alert">
          {error}
        </p>
      )}
      {Object.keys(fields).map((field) => {
        console.log("types", types)
        const fieldType = types[field];
        if (!fieldType) return null;
        const sub = withOverrides(toInterface(fieldType, field, fieldType.id), metadata, field);
        const Component = TypeComponents[sub.type];
        if (!Component) {
          console.log("shit")
          return (
            <p key={field} className="text-sm italic">
              Type non supporté : {String(sub.type)} ({field})
            </p>
          );
        }
        console.log("OK")
        return (
          <div key={field} className="ts-subfield">
            <span className="ts-subfield-label">{field}</span>
            {Component ? (
              <Component
                component={{ [field]: value[field] }}
                setter={(data: Record<string, unknown>) => setField(field, data[field])}
                type_interface={sub}
              />
            ) : (
              <p className="ts-note">Type non supporté : {String(sub.type)}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FreeDictionary({ setter, component, type_interface }: TypedSetter) {
  const { name } = type_interface;
  const [rows, setRows] = useState<Row[]>(() =>
    Object.entries(component[name] ?? {}).map(([key, value]) => ({ key, value: String(value) })),
  );

  function commit(next: Row[]) {
    setRows(next);
    const dict: Record<string, string> = {};
    for (const row of next) {
      if (row.key.trim()) dict[row.key.trim()] = row.value;
    }
    setter({ ...component, [name]: dict });
  }

  const update = (index: number, patch: Partial<Row>) =>
    commit(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <div className="ts-dict">
      {rows.map((row, i) => (
        <div key={i} className="ts-row">
          <input
            className="ts-input"
            aria-label={`Clé ${i + 1}`}
            placeholder="clé"
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
          />
          <input
            className="ts-input"
            aria-label={`Valeur ${i + 1}`}
            placeholder="valeur"
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <button
            type="button"
            className="ts-icon-btn"
            aria-label={`Supprimer la ligne ${i + 1}`}
            onClick={() => commit(rows.filter((_, j) => j !== i))}
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="ts-add"
        onClick={() => setRows([...rows, { key: "", value: "" }])}
      >
        <Plus size={16} aria-hidden />
        Ajouter
      </button>
    </div>
  );
}

export default function DictionarySetter(props: TypedSetter) {
  const iface = props.type_interface.metadata.interface;
  console.log(iface)
  if (iface && typeof iface === "object" && Object.keys(iface).length > 0) {
    return <InterfaceDictionary {...props} />;
  }
  return <FreeDictionary {...props} />;
}
