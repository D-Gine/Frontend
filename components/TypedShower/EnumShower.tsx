"use client";

import { value } from "@/app/characters/types";
import { useEnumName } from "./resolve";

export function EnumShower(data: value) {
  const name = useEnumName(data.metadata, data.value);
  return (
    <div className="flex flex-row gap-3">
      <label className="font-bold">{data.keyname}:</label>
      <div>{name ?? String(data.value ?? "—")}</div>
    </div>
  );
}
