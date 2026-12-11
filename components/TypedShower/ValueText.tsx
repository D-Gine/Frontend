"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React from "react";
import {
  hasInterface,
  useEnumName,
  useInterfaceFields,
  useListItemType,
} from "./resolve";
import { type as TypeShape } from "../TypedSetters/typed_setter.type";
import { fieldLabel } from "./field_labels";

type Meta = { [key: string]: any };

// "animal_handling" -> "Animal handling"
function humanKey(key: string) {
  const text = key.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isEmpty(v: unknown) {
  return v === undefined || v === null || v === "";
}

function EnumText({
  metadata,
  options,
  value,
}: {
  metadata: Meta;
  options?: any[];
  value: any;
}) {
  const name = useEnumName(metadata, value, options);
  return <>{name ?? String(value)}</>;
}

function DictionaryText({
  metadata,
  value,
  stacked,
  compact,
}: {
  metadata: Meta;
  value: any;
  stacked?: boolean;
  compact?: boolean;
}) {
  const fields = useInterfaceFields(metadata);
  const dict: Record<string, any> = typeof value === "object" ? value : {};

  if (!hasInterface(metadata)) {
    const entries = Object.entries(dict).map(([k, v]) => `${humanKey(k)}: ${String(v)}`);
    return stacked ? (
      <>
        {entries.map((e) => (
          <span key={e} className="block">
            {e}
          </span>
        ))}
      </>
    ) : (
      <>{entries.join(", ")}</>
    );
  }
  if (fields.length === 0) return <>…</>;
  if (stacked) {
    const single = fields.length === 1;
    return (
      <>
        {fields.map(({ field, iface }) => (
          <span key={field} className="block">
            {!single && <>{fieldLabel(field)}: </>}
            <ValueText
              type={iface.base}
              metadata={iface.restrictions}
              options={iface.options}
              item={iface.item}
              value={dict[field]}
              stacked={single}
            />
          </span>
        ))}
      </>
    );
  }
  // compact: the items of a list ("Fighter 3") read better without the names
  // of the fields ("class: Fighter, level: 3").
  if (compact) {
    return (
      <>
        {fields.map(({ field, iface }, i) => (
          <React.Fragment key={field}>
            {i > 0 && " "}
            <ValueText
              type={iface.base}
              metadata={iface.restrictions}
              options={iface.options}
              item={iface.item}
              value={dict[field]}
            />
          </React.Fragment>
        ))}
      </>
    );
  }
  return (
    <>
      {fields.map(({ field, iface }, i) => (
        <React.Fragment key={field}>
          {i > 0 && ", "}
          {fieldLabel(field)}:{" "}
          <ValueText
            type={iface.base}
            metadata={iface.restrictions}
            options={iface.options}
            item={iface.item}
            value={dict[field]}
          />
        </React.Fragment>
      ))}
    </>
  );
}

function ListText({
  metadata,
  item,
  value,
  stacked,
}: {
  metadata: Meta;
  item?: TypeShape;
  value: any;
  stacked?: boolean;
}) {
  const nested = useListItemType(metadata, item);
  const items: any[] = Array.isArray(value) ? value : [];
  if (!nested) return <>…</>;
  if (stacked) {
    return (
      <>
        {items.map((item, i) => (
          <span key={i} className="block">
            <ValueText
              type={nested.base}
              metadata={nested.restrictions}
              options={nested.options}
              item={nested.item}
              value={item}
              compact
            />
          </span>
        ))}
      </>
    );
  }
  return (
    <>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && " ; "}
          <ValueText
            type={nested.base}
            metadata={nested.restrictions}
            options={nested.options}
            item={nested.item}
            value={item}
            compact
          />
        </React.Fragment>
      ))}
    </>
  );
}

// Inline, readable text of a value: enum ids are replaced by their
// names, dictionaries and lists are rendered from their resolved types.
// `stacked` puts the top-level fields / items one per line (for blocks).
export function ValueText({
  type,
  metadata = {},
  options,
  item,
  value,
  stacked,
  compact,
}: {
  type: string;
  metadata?: Meta;
  options?: any[];
  item?: TypeShape;
  value: any;
  stacked?: boolean;
  compact?: boolean;
}): React.JSX.Element {
  if (isEmpty(value)) return <>—</>;
  switch (type) {
    case "enum":
    case "enum_tag":
      return <EnumText metadata={metadata} options={options} value={value} />;
    case "dictionary":
      return (
        <DictionaryText
          metadata={metadata}
          value={value}
          stacked={stacked}
          compact={compact}
        />
      );
    case "list":
      return <ListText metadata={metadata} item={item} value={value} stacked={stacked} />;
    default:
      return (
        <>{typeof value === "object" ? JSON.stringify(value) : String(value)}</>
      );
  }
}
