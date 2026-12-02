"use client";

import { useParams } from "next/navigation";
import Dropdown from "../DropDown/Dropdown";
import { useEnumOptions } from "./enum_options";
import { TypedSetter } from "./typed_setter.type";

export default function EnumSetter({
  setter,
  component,
  type_interface,
}: TypedSetter) {
  const { name, metadata } = type_interface;
  const params = useParams<{ ruleset_id: string }>();

  const staticValues: any[] | undefined = metadata.possible_values;
  const hasStatic = Array.isArray(staticValues) && staticValues.length > 0;
  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];

  const { options, loading, error } = useEnumOptions(
    hasStatic ? undefined : params?.ruleset_id,
    tags,
  );
  const list = hasStatic ? staticValues! : options;

  return (
    <label className="flex flex-row justify-between gap-5 text-[rgba(250,220,150,0.5)]">
      <p>
        select <span className="font-bold">{type_interface.name}:</span>
      </p>
      <div className="flex w-full flex-col gap-1">
        <Dropdown
          current_value={component[name]}
          value_list={list}
          onChange={(v) => setter({ ...component, [name]: v })}
        />
        {loading && <span className="text-xs italic">chargement…</span>}
        {error && <span className="text-xs italic text-red-400">{error}</span>}
      </div>

      {/* TODO make a good custom component */}
    </label>
  );
}
