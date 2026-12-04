"use client";

import { value } from "@/app/characters/types";
import { hasInterface, useInterfaceFields } from "./resolve";
import { TypeComponents } from "./utils";

export function DictionaryShower(data: value) {
  const fields = useInterfaceFields(data.metadata);
  const dict: Record<string, any> =
    data.value && typeof data.value === "object" ? data.value : {};

  return (
    <div>
      <label className="font-bold">{data.keyname}</label>
      <ul className="indent-4">
        {hasInterface(data.metadata)
          ? fields.map(({ field, iface }) => {
              const Comp = TypeComponents[iface.base];
              return (
                <li key={field}>
                  {Comp ? (
                    <Comp
                      keyname={field}
                      value={dict[field]}
                      metadata={iface.restrictions}
                      type={iface.base}
                    />
                  ) : (
                    <span>
                      {field}: {String(dict[field] ?? "—")}
                    </span>
                  )}
                </li>
              );
            })
          : Object.entries(dict).map(([k, v]) => (
              <li key={k}>
                {k}: {String(v)}
              </li>
            ))}
      </ul>
    </div>
  );
}
