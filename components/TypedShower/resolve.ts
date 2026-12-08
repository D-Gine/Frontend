"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useParams } from "next/navigation";
import { useEnumOptions } from "../TypedSetters/enum_options";
import { useTypes } from "../TypedSetters/type_cache";
import { type } from "../TypedSetters/typed_setter.type";
import { sortFields } from "./field_labels";

type Meta = { [key: string]: any };

// Name of the enum matching `value` (an enum id). Uses the options of the type
// when provided, otherwise asks the API with the tags of the type (cached).
export function useEnumName(
  metadata: Meta,
  value: any,
  options?: any[],
): string | undefined {
  const params = useParams<{ ruleset_id: string }>();
  const staticValues =
    Array.isArray(options) && options.length > 0 ? options : undefined;
  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];
  const { options: fetched } = useEnumOptions(
    staticValues ? undefined : params?.ruleset_id,
    tags,
  );
  const list: { id: string; name: string }[] = staticValues ?? fetched;
  return list.find((o) => o.id === value)?.name;
}

// Type of the items of a list: already resolved (`item`) or fetched from the
// id in restrictions.type. undefined while loading.
export function useListItemType(metadata: Meta, item?: type): type | undefined {
  const params = useParams<{ ruleset_id: string }>();
  const itemTypeId: string | undefined =
    typeof metadata.type === "string" ? metadata.type : undefined;
  const skip = Boolean(item) || !itemTypeId;
  const { types } = useTypes(
    skip ? undefined : params?.ruleset_id,
    skip ? {} : { item: itemTypeId as string },
  );
  return item ?? types.item;
}

export function hasInterface(metadata: Meta): boolean {
  return (
    !!metadata.interface &&
    typeof metadata.interface === "object" &&
    Object.keys(metadata.interface).length > 0
  );
}

// Fields of a dictionary interface with their resolved types (only the fields
// already loaded are returned).
export function useInterfaceFields(
  metadata: Meta,
): { field: string; iface: type }[] {
  const params = useParams<{ ruleset_id: string }>();
  const fields: Record<string, string> = hasInterface(metadata)
    ? metadata.interface
    : {};
  const { types } = useTypes(params?.ruleset_id, fields);
  return sortFields(
    Object.keys(fields)
      .filter((f) => types[f])
      .map((f) => ({ field: f, iface: { ...types[f], name: f } })),
  );
}
