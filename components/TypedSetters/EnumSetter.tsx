"use client";

import { useEffect } from "react";
import { getChooser } from "./choosers";
import OptionDetail from "./choosers/OptionDetail";
import { resolveIcon } from "./choosers/icons";
import { sameValue, toOption } from "./choosers/types";
import { resolveDependency, takenElsewhere } from "./dependent_choices";
import { useEnumOptions } from "./enum_options";
import { useRulesetId } from "./ruleset_id";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";
import "./setters.css";

const isSet = (v: unknown) => v !== undefined && v !== null && v !== "";

export default function EnumSetter({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const { base, restrictions = {}, options: staticValues } = type_interface;
  const name = type_interface.name ?? base;
  const rulesetId = useRulesetId();

  const tags: string[] = Array.isArray(restrictions.tags) ? restrictions.tags : [];
  const byTags = tags.length > 0;

  const { options, loading, error } = useEnumOptions(byTags ? rulesetId : undefined, tags);
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
  const list: unknown[] = byTags ? options : Array.isArray(staticValues) ? staticValues : [];

  const all = list.map((raw) => {
    const option = toOption(raw);
    return { ...option, icon: resolveIcon(option, restrictions.icons) };
  });

  const value = component[name];
  const ready = !loading && !error && all.length > 0;
  const invalid = ready && isSet(value) && !all.some((option) => sameValue(option, value));

  useEffect(() => {
    if (invalid) setter({ ...component, [name]: undefined });
  }, [invalid]);

  const dependency = resolveDependency(restrictions, components);
  const only: string[] | undefined = Array.isArray(restrictions.only)
    ? restrictions.only
    : dependency?.from;
  const exclude: string[] = [
    ...(Array.isArray(restrictions.exclude) ? restrictions.exclude : []),
    ...takenElsewhere(restrictions, components),
  ];

  const choices = all.filter((option) => {
    if (!invalid && isSet(value) && sameValue(option, value)) return true;
    if (only && !only.includes(option.key)) return false;
    return !exclude.includes(option.key);
  });

  const Chooser = getChooser(restrictions.display);
  const picked = invalid ? undefined : choices.find((option) => sameValue(option, value));

  return (
    <div className="ts-field">
      {choices.length > 0 ? (
        <Chooser
          options={choices}
          value={invalid ? undefined : value}
          onChange={(next) => setter({ ...component, [name]: next })}
          label={name}
        />
      ) : (
        !loading && !error && <p className="ts-note">Aucune option disponible</p>
      )}
      {picked && restrictions.display !== "slides" && <OptionDetail option={picked} />}
      {loading && <p className="ts-note">chargement…</p>}
      {error && (
        <p className="ts-note ts-note--error" role="alert">
          {error}
        </p>
      )}
      {byTags && !rulesetId && (
        <p className="ts-note ts-note--error" role="alert">
          Ruleset introuvable dans l'URL : les options ne peuvent pas être chargées.
        </p>
      )}
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}