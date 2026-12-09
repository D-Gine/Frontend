"use client";

import { useId } from "react";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";
import GenerateButton from "./GenerateButton";
import "./setters.css";

// Text field. When the restrictions hold `suggestions` they are offered as the
// player types, but any text can be written.
export default function StringSetter({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const { base, restrictions = {} } = type_interface;
  const name = type_interface.name ?? base;
  const listId = useId();
  const suggestions: string[] = Array.isArray(restrictions.suggestions)
    ? restrictions.suggestions
    : [];
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
  return (
    <>
      <GenerateButton
        typeId={type_interface.type_id}
        components={components}
        onGenerated={(value) => setter({ ...component, [name]: value })}
      />
      <input
        className="ts-input"
        type="text"
        aria-label={name}
        placeholder="—"
        value={component[name] ?? ""}
        maxLength={restrictions.max ?? restrictions.max_length}
        list={suggestions.length > 0 ? listId : undefined}
        onChange={(e) => setter({ ...component, [name]: e.target.value })}
      />
      {suggestions.length > 0 && (
        <datalist id={listId}>
          {suggestions.map((text) => (
            <option key={text} value={text} />
          ))}
        </datalist>
      )}
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </>
  );
}
