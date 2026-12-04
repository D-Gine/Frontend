"use client";

import { getNumberInput } from "./numbers";
import { useNumberField } from "./numbers/useNumberField";
import { TypedSetter } from "./typed_setter.type";
import { useTypeValidation } from "./use_type_validation";
import "./setters.css";

export default function IntSetter({
  setter,
  component,
  type_interface,
  components,
  skipValidation,
}: TypedSetter) {
  const { base, restrictions = {} } = type_interface;
  const name = type_interface.name ?? base;
  // "number" is whole by default (see useNumberField)
  const field = useNumberField(
    component[name],
    { ...restrictions, type: base === "number" ? "int" : base },
    (value) => setter({ ...component, [name]: value }),
  );
  const validationError = useTypeValidation(
    type_interface.type_id,
    component[name],
    components,
    skipValidation,
  );
  const NumberInput = getNumberInput(restrictions.display);
  return (
    <>
      <NumberInput field={field} label={name} />
      {validationError && (
        <p className="ts-note ts-note--error" role="alert">
          {validationError}
        </p>
      )}
    </>
  );
}
