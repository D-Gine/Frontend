"use client";

import { value } from "@/app/characters/types";
import { useListItemType } from "./resolve";
import { TypeComponents } from "./utils";

export function ListShower(data: value) {
  const nested = useListItemType(data.metadata);
  const items: any[] = Array.isArray(data.value) ? data.value : [];
  const Comp = nested ? TypeComponents[nested.type] : undefined;
  return (
    <div>
      <label className="font-bold">{data.keyname}</label>
      <ul className="indent-4">
        {items.map((elem: any, index: number) => (
          <li key={`${data.keyname}-${index}`}>
            {nested && Comp ? (
              <Comp
                keyname={`${data.keyname} n°${index}`}
                value={elem}
                metadata={nested.metadata}
                type={nested.type}
              />
            ) : (
              <span>{String(elem ?? "—")}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
