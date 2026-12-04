"use client";

import { useParams } from "next/navigation";
import Dropdown from "../DropDown/Dropdown";
import { useEnumOptions } from "./enum_options";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";

export default function EnumSetter({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const { base, restrictions = {}, options: staticValues } = type_interface;
  const name = type_interface.name ?? base;
  const params = useParams<{ ruleset_id: string }>();

  const hasStatic = Array.isArray(staticValues) && staticValues.length > 0;
  const tags: string[] = Array.isArray(restrictions.tags)
    ? restrictions.tags
    : [];

  const { options, loading, error } = useEnumOptions(
    hasStatic ? undefined : params?.ruleset_id,
    tags,
  );
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
  const list = hasStatic ? staticValues! : options;

  return (
    <label className="flex flex-row justify-between gap-5 text-[rgba(250,220,150,0.5)]">
      <p>
        select <span className="font-bold">{name}:</span>
      </p>
      <div className="flex w-full flex-col gap-1">
        <Dropdown
          current_value={component[name]}
          value_list={list}
          onChange={(v) => setter({ ...component, [name]: v })}
        />
        {loading && <span className="text-xs italic">chargement…</span>}
        {error && <span className="text-xs italic text-red-400">{error}</span>}
        {validationError && (
          <span className="text-xs italic text-red-400">{validationError}</span>
        )}
      </div>

      {/* TODO make a good custom component */}
    </label>
  );
}
