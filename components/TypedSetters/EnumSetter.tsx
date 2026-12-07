"use client";

import { useParams } from "next/navigation";
import { getChooser } from "./choosers";
import { resolveIcon } from "./choosers/icons";
import { sameValue, toOption } from "./choosers/types";
import { resolveDependency, takenElsewhere } from "./dependent_choices";
import { useEnumOptions } from "./enum_options";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";
import "./setters.css";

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
  const tags: string[] = Array.isArray(restrictions.tags) ? restrictions.tags : [];

  const { options, loading, error } = useEnumOptions(hasStatic ? undefined : params?.ruleset_id, tags);
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
  const list: unknown[] = hasStatic ? staticValues! : options;

  // restrictions.only: the only options allowed; restrictions.exclude: options
  // that cannot be picked (already taken elsewhere). The current value always
  // stays visible so that the field never shows an empty selection.
  // They can come from the parent list (item restrictions) or from this
  // type's own rules (`depends_on`, `exclude_from`).
  const dependency = resolveDependency(restrictions, components);
  const only: string[] | undefined = Array.isArray(restrictions.only)
    ? restrictions.only
    : dependency?.from;
  const exclude: string[] = [
    ...(Array.isArray(restrictions.exclude) ? restrictions.exclude : []),
    ...takenElsewhere(restrictions, components),
  ];
  const current = component[name];

  const choices = list
    .map((raw) => {
      const option = toOption(raw);
      return { ...option, icon: resolveIcon(option, restrictions.icons) };
    })
    .filter((o) => {
      if (current !== undefined && sameValue(o, current)) return true;
      if (only && !only.includes(o.key)) return false;
      return !exclude.includes(o.key);
    });

  const Chooser = getChooser(restrictions.display);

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
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}
