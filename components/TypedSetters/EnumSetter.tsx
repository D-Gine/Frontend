"use client";

import { useParams } from "next/navigation";
import { getChooser } from "./choosers";
import { resolveIcon } from "./choosers/icons";
import { toOption } from "./choosers/types";
import { useEnumOptions } from "./enum_options";
import { TypedSetter } from "./typed_setter.type";
import "./setters.css";

export default function EnumSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  const params = useParams<{ ruleset_id: string }>();

  const staticValues: unknown[] | undefined = metadata.possible_values;
  const hasStatic = Array.isArray(staticValues) && staticValues.length > 0;
  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];

  const { options, loading, error } = useEnumOptions(hasStatic ? undefined : params?.ruleset_id, tags);
  const list: unknown[] = hasStatic ? staticValues! : options;

  const choices = list.map((raw) => {
    const option = toOption(raw);
    return { ...option, icon: resolveIcon(option, metadata.icons) };
  });

  const Chooser = getChooser(metadata.display);

  return (
    <div className="ts-field">
      {choices.length > 0 ? (
        <Chooser
          options={choices}
          value={component[name]}
          onChange={(value) => setter({ ...component, [name]: value })}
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
    </div>
  );
}
