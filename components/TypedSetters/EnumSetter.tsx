"use client";

import { useEffect } from "react";
import { getChooser } from "./choosers";
import { resolveIcon } from "./choosers/icons";
import { sameValue, toOption } from "./choosers/types";
import { useEnumOptions } from "./enum_options";
import { useRulesetId } from "./ruleset_id";
import { TypedSetter } from "./typed_setter.type";
import "./setters.css";

export default function EnumSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  console.log("enum", name, metadata.display, metadata.deep);
  const rulesetId = useRulesetId();

  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];
  const staticValues: unknown[] = Array.isArray(metadata.possible_values)
    ? metadata.possible_values
    : [];
  const byTags = tags.length > 0;

  const { options, loading, error } = useEnumOptions(byTags ? rulesetId : undefined, tags);
  const list: unknown[] = byTags ? options : staticValues;

  const choices = list.map((raw) => {
    const option = toOption(raw);
    return { ...option, icon: resolveIcon(option, metadata.icons) };
  });

  const value = component[name];
  const ready = !loading && !error && choices.length > 0;
  const invalid =
    ready && value !== undefined && value !== null && value !== "" &&
    !choices.some((option) => sameValue(option, value));

  useEffect(() => {
    if (invalid) setter({ ...component, [name]: undefined });
  }, [invalid]);

  const Chooser = getChooser(metadata.display);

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
    </div>
  );
}