"use client";

import { TypedSetter } from "./typed_setter.type";
import "./setters.css";

export default function StringSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  return (
    <input
      className="ts-input"
      type="text"
      aria-label={name}
      placeholder="—"
      value={component[name] ?? ""}
      maxLength={metadata.max}
      onChange={(e) => setter({ ...component, [name]: e.target.value })}
    />
  );
}