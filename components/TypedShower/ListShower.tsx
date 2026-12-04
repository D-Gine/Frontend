"use client";

import { value } from "@/app/characters/types";
import { useListItemType } from "./resolve";
import { TypeComponents } from "./utils";

export function ListShower(data: value) {
  const nested = useListItemType(data.metadata);
  const items: any[] = Array.isArray(data.value) ? data.value : [];
  const Comp = nested ? TypeComponents[nested.base] : undefined;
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
                metadata={nested.restrictions}
                type={nested.base}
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
