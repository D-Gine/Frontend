"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useParams } from "next/navigation";
import { useEnumOptions } from "../TypedSetters/enum_options";
import { toInterface } from "../TypedSetters/to_interface";
import { useTypes } from "../TypedSetters/type_cache";
import { type } from "../TypedSetters/typed_setter.type";

type Meta = { [key: string]: any };

// Name of the enum matching `value` (an enum id). Uses metadata.possible_values
// when provided, otherwise asks the API with the tags of the type (cached).
export function useEnumName(metadata: Meta, value: any): string | undefined {
  const params = useParams<{ ruleset_id: string }>();
  const staticValues =
    Array.isArray(metadata.possible_values) && metadata.possible_values.length > 0
      ? metadata.possible_values
      : undefined;
  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];
  const { options } = useEnumOptions(
    staticValues ? undefined : params?.ruleset_id,
    tags,
  );
  const list: { id: string; name: string }[] = staticValues ?? options;
  return list.find((o) => o.id === value)?.name;
}

// Type of the items of a list: already resolved (metadata.nested) or fetched
// from metadata.item_type. undefined while loading.
export function useListItemType(metadata: Meta): type | undefined {
  const params = useParams<{ ruleset_id: string }>();
  const itemTypeId: string | undefined =
    typeof metadata.item_type === "string" ? metadata.item_type : undefined;
  const skip = Boolean(metadata.nested) || !itemTypeId;
  const { types } = useTypes(
    skip ? undefined : params?.ruleset_id,
    skip ? {} : { item: itemTypeId as string },
  );
  if (metadata.nested) return metadata.nested;
  const item = types.item;
  return item ? toInterface(item, item.name ?? item.base, item.id) : undefined;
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
  return Object.keys(fields)
    .filter((f) => types[f])
    .map((f) => ({ field: f, iface: toInterface(types[f], f, types[f].id) }));
}
