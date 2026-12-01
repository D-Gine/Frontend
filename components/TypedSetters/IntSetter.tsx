"use client";

import { getNumberInput } from "./numbers";
import { useNumberField } from "./numbers/useNumberField";
import { TypedSetter } from "./typed_setter.type";
import "./setters.css";

export default function IntSetter({ setter, component, type_interface }: TypedSetter) {
  const { name, metadata } = type_interface;
  const field = useNumberField(component[name], metadata, (value) =>
    setter({ ...component, [name]: value }),
  );
  const NumberInput = getNumberInput(metadata.display);
  return <NumberInput field={field} label={name} />;
}