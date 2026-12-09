"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { TypedSetter } from "./typed_setter.type";
import { useTypes } from "./type_cache";
import { TypeComponents } from "./utils";
import {
  abilityHint,
  abilityModifier,
  abilityShort,
  fieldLabel,
  isAbilityDict,
  sortFields,
} from "../TypedShower/field_labels";
import { rangeText } from "./numbers/useNumberField";
import { withOverrides } from "./overrides";
import { useRulesetId } from "./ruleset_id";
import { useTypeValidation } from "./use_type_validation";
import GenerateButton from "./GenerateButton";
import { NestedGenerate } from "./generate_scope";
import StartingEquipmentSetter from "./StartingEquipmentSetter";
import "./setters.css";

type Row = { key: string; value: string };

function InterfaceDictionary({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const { base, restrictions = {} } = type_interface;
  const name = type_interface.name ?? base;
  const params = useParams<{ id?: string; ruleset_id?: string }>();
  const rulesetId = useRulesetId();
  const fields: Record<string, string> = restrictions.interface;
  const { types, loading, error } = useTypes(rulesetId, fields);
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );

  const current = component[name];
  const value: Record<string, unknown> = current && typeof current === "object" ? current : {};

  function setField(field: string, fieldValue: unknown) {
    const next = { ...value };
    if (fieldValue === undefined) delete next[field];
    else next[field] = fieldValue;
    setter({ ...component, [name]: next });
  }

  const abilities = isAbilityDict(Object.keys(fields));
  const firstRestrictions = (Object.values(types)[0]?.restrictions ?? {}) as Record<string, unknown>;
  const range = rangeText(
    typeof firstRestrictions.min === "number" ? firstRestrictions.min : undefined,
    typeof firstRestrictions.max === "number" ? firstRestrictions.max : undefined,
  );

  return (
    <div
      className={
        abilities
          ? "ts-dict ts-dict--abilities"
          : restrictions.display === "grid"
            ? "ts-dict ts-dict--grid"
            : "ts-dict"
      }
    >
      {loading && <p className="ts-note">loading…</p>}
      {error && (
        <p className="ts-note ts-note--error" role="alert">
          {error}
        </p>
      )}
      {abilities && (
        <p className="ts-abilities-intro">
          {range ? `${range}. ` : ""}10 is average. The modifier is what gets added to checks, saving throws and attacks.
        </p>
      )}
      {sortFields(Object.keys(fields).map((field) => ({ field }))).map(({ field }) => {
        const fieldType = types[field];
        if (!fieldType) return null;
        const base = withOverrides({ ...fieldType, name: field }, restrictions, field);
        // the abilities are set with a stepper, whatever the type says
        const sub = abilities ? { ...base, restrictions: { ...base.restrictions, display: "stepper" } } : base;
        const Component = TypeComponents[sub.base];
        // a label is useless on a dictionary of one field or on a big carousel,
        // which carries the name of the choice itself
        const labelled = Object.keys(fields).length > 1 && sub.restrictions?.display !== "slides";
        const input = Component ? (
          <Component
            component={{ [field]: value[field] }}
            setter={(data: Record<string, unknown>) => setField(field, data[field])}
            type_interface={sub}
            components={components}
          />
        ) : (
          <p className="ts-note">Unsupported type: {String(sub.base)}</p>
        );
        if (abilities) {
          return (
            <div key={field} className="ts-subfield ts-ability">
              <div className="ts-ability-top">
                <span className="ts-ability-abbr" aria-hidden>
                  {abilityShort(field)}
                </span>
                <span className="ts-subfield-label">{fieldLabel(field)}</span>
              </div>
              <p className="ts-ability-desc">{abilityHint(field)}</p>
              <div className="ts-ability-foot">
                {input}
                <span className="ts-ability-mod" aria-label={`${fieldLabel(field)} modifier`}>
                  <b>{abilityModifier(value[field])}</b>
                  <i>Modifier</i>
                </span>
              </div>
            </div>
          );
        }
        return (
          <div key={field} className="ts-subfield">
            {labelled && <span className="ts-subfield-label">{fieldLabel(field)}</span>}
            {input}
          </div>
        );
      })}
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}

function FreeDictionary({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const name = type_interface.name ?? type_interface.base;
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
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
            aria-label={`Key ${i + 1}`}
            placeholder="key"
            value={row.key}
            onChange={(e) => update(i, { key: e.target.value })}
          />
          <input
            className="ts-input"
            aria-label={`Value ${i + 1}`}
            placeholder="valeur"
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <button
            type="button"
            className="ts-icon-btn"
            aria-label={`Delete row ${i + 1}`}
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
        Add
      </button>
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}

export default function DictionarySetter(props: TypedSetter) {
  const { component, setter, type_interface, components } = props;
  const name = type_interface.name ?? type_interface.base;
  const iface = type_interface.restrictions?.interface;

  let content;
  if (type_interface.restrictions?.guide?.kind === "starting_equipment") {
    content = <StartingEquipmentSetter {...props} />;
  } else if (iface && typeof iface === "object" && Object.keys(iface).length > 0) {
    content = <InterfaceDictionary {...props} />;
  } else {
    content = <FreeDictionary {...props} />;
  }

  return (
    <>
      <GenerateButton
        typeId={type_interface.type_id}
        components={components}
        onGenerated={(value) => setter({ ...component, [name]: value })}
      />
      <NestedGenerate>{content}</NestedGenerate>
    </>
  );
}
