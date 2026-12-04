"use client";

import { useId } from "react";
import { TypedSetter } from "./typed_setter.type";
import "./setters.css";

// Text field. When the metadata holds `suggestions` they are offered as the
// player types, but any text can be written.
export default function StringSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  const listId = useId();
  const suggestions: string[] = Array.isArray(metadata.suggestions)
    ? metadata.suggestions
    : [];
  return (
    <>
      <input
        className="ts-input"
        type="text"
        aria-label={name}
        placeholder="—"
        value={component[name] ?? ""}
        maxLength={metadata.max ?? metadata.max_length}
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
    </>
  );
}
