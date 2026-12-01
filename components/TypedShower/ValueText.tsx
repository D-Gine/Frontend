"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React from "react";
import {
  hasInterface,
  useEnumName,
  useInterfaceFields,
  useListItemType,
} from "./resolve";

type Meta = { [key: string]: any };

function isEmpty(v: unknown) {
  return v === undefined || v === null || v === "";
}

function EnumText({ metadata, value }: { metadata: Meta; value: any }) {
  const name = useEnumName(metadata, value);
  return <>{name ?? String(value)}</>;
}

function DictionaryText({ metadata, value }: { metadata: Meta; value: any }) {
  const fields = useInterfaceFields(metadata);
  const dict: Record<string, any> = typeof value === "object" ? value : {};

  if (!hasInterface(metadata)) {
    return (
      <>
        {Object.entries(dict)
          .map(([k, v]) => `${k}: ${String(v)}`)
          .join(", ")}
      </>
    );
  }
  if (fields.length === 0) return <>…</>;
  return (
    <>
      {fields.map(({ field, iface }, i) => (
        <React.Fragment key={field}>
          {i > 0 && ", "}
          {field}:{" "}
          <ValueText
            type={iface.type}
            metadata={iface.metadata}
            value={dict[field]}
          />
        </React.Fragment>
      ))}
    </>
  );
}

function ListText({ metadata, value }: { metadata: Meta; value: any }) {
  const nested = useListItemType(metadata);
  const items: any[] = Array.isArray(value) ? value : [];
  if (!nested) return <>…</>;
  return (
    <>
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && " ; "}
          <ValueText
            type={nested.type}
            metadata={nested.metadata}
            value={item}
          />
        </React.Fragment>
      ))}
    </>
  );
}

// Inline, readable text of a value: enum ids are replaced by their
// names, dictionaries and lists are rendered from their resolved types.
export function ValueText({
  type,
  metadata,
  value,
}: {
  type: string;
  metadata: Meta;
  value: any;
}): React.JSX.Element {
  if (isEmpty(value)) return <>—</>;
  switch (type) {
    case "enum":
    case "enum_tag":
      return <EnumText metadata={metadata} value={value} />;
    case "dictionary":
      return <DictionaryText metadata={metadata} value={value} />;
    case "list":
      return <ListText metadata={metadata} value={value} />;
    default:
      return (
        <>{typeof value === "object" ? JSON.stringify(value) : String(value)}</>
      );
  }
}
