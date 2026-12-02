"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { toInterface } from "./to_interface";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";

type Row = { key: string; value: string };

const inputStyle: React.CSSProperties = {
  flex: 1,
  minWidth: 0,
  padding: "8px 12px",
  background: "rgba(10,8,5,0.6)",
  border: "1px solid rgba(139,115,85,0.4)",
  borderRadius: "4px",
  color: "#e8d5a3",
  fontSize: "14px",
  fontFamily: "'Crimson Text', Georgia, serif",
  outline: "none",
  boxSizing: "border-box",
};

// Dictionary with a typed interface: { field: type id }. Each field type is
// fetched (cached) and rendered with the matching setter.
function InterfaceDictionary({
  setter,
  component,
  type_interface,
}: TypedSetter) {
  const { name, metadata } = type_interface;
  const params = useParams<{ id?: string; ruleset_id?: string }>();
  const rulesetId = params?.ruleset_id ?? params?.id;
  const fields: Record<string, string> = metadata.interface;
  const { types, loading, error } = useTypes(rulesetId, fields);

  console.log("type_interface", type_interface)
  console.log(types, loading, error)
  const current = component[name];
  const value: Record<string, any> =
    current && typeof current === "object" ? current : {};

  function setField(field: string, fieldValue: any) {
    const next = { ...value };
    if (fieldValue === undefined) delete next[field];
    else next[field] = fieldValue;
    setter({ ...component, [name]: next });
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {loading && <span className="text-xs italic">chargement…</span>}
      {error && <span className="text-xs italic text-red-400">{error}</span>}
      {Object.keys(fields).map((field) => {
        console.log("types", types)
        const fieldType = types[field];
        if (!fieldType) return null;
        const sub = toInterface(fieldType, field, fieldType.id);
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
          <Component
            key={field}
            component={{ [field]: value[field] }}
            setter={(data: any) => setField(field, data[field])}
            type_interface={sub}
          />
        );
      })}
    </div>
  );
}

// Dictionary without interface: free key / value rows.
function FreeDictionary({ setter, component, type_interface }: TypedSetter) {
  const { name } = type_interface;

  const [rows, setRows] = useState<Row[]>(() =>
    Object.entries(component[name] ?? {}).map(([key, value]) => ({
      key,
      value: String(value),
    })),
  );

  function commit(next: Row[]) {
    setRows(next);
    const dict: Record<string, string> = {};
    for (const r of next) {
      if (r.key.trim() !== "") dict[r.key.trim()] = r.value;
    }
    setter({ ...component, [name]: dict });
  }

  function update(i: number, patch: Partial<Row>) {
    commit(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  return (
    <div className="flex flex-col gap-2 text-[rgba(250,220,150,0.5)]">
      <p>
        fill <span className="font-bold">{name}</span>
      </p>
      {rows.map((row, i) => (
        <div key={i} className="flex flex-row items-center gap-2">
          <input
            style={inputStyle}
            placeholder="key"
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="value"
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <button
            type="button"
            onClick={() => commit(rows.filter((_, idx) => idx !== i))}
            className="px-2 text-[#c9a35a] hover:text-[#e8d5a3]"
            aria-label="remove entry"
          >
            ✕
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => commit([...rows, { key: "", value: "" }])}
        className="ghost-btn self-start rounded-sm px-3 py-1 text-xs uppercase tracking-widest text-[#8b7045]"
      >
        + add entry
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
