import type { ComponentType } from "react";
import StepperNumberInput from "./stepperNumberInput";
import TextNumberInput from "./textNumberInput";
import type { NumberInputProps } from "./useNumberField";

const NUMBER_INPUTS: Record<string, ComponentType<NumberInputProps>> = {
  input: TextNumberInput,
  stepper: StepperNumberInput,
};

export function getNumberInput(display: unknown): ComponentType<NumberInputProps> {
  return NUMBER_INPUTS[String(display)] ?? TextNumberInput;
}