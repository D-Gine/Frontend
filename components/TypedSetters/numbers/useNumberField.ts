"use client";

import { useEffect, useState } from "react";
import { clamp } from "@/app/utils/clamp";

const asNumber = (v: unknown) => (typeof v === "number" ? v : undefined);

export function rangeText(min?: number, max?: number) {
  if (min !== undefined && max !== undefined) return `Between ${min} and ${max}`;
  if (min !== undefined) return `Minimum ${min}`;
  if (max !== undefined) return `Maximum ${max}`;
  return "";
}

export function useNumberField(
  initial: unknown,
  metadata: Record<string, unknown>,
  onChange: (value: number | undefined) => void,
) {
  const integer = metadata.type === "int";
  const min = asNumber(metadata.min);
  const max = asNumber(metadata.max);
  const step = asNumber(metadata.step) ?? 1;
  const [text, setText] = useState(initial === undefined || initial === null ? "" : String(initial));

  useEffect(() => {
    const next = initial === undefined || initial === null ? "" : String(initial);
    if (parse(text) !== (typeof initial === "number" ? initial : undefined)) {
      setText(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const allowMinus = min === undefined || min < 0;
  const pattern = new RegExp(
    `^${allowMinus ? "-?" : ""}\\d*${integer ? "" : "([.,]\\d*)?"}$`,
  );

  function parse(raw: string): number | undefined {
    const normalized = raw.replace(",", ".").trim();
    if (normalized === "" || normalized === "-") return undefined;
    const number = Number(normalized);
    if (Number.isNaN(number)) return undefined;
    const clamped = clamp(integer ? Math.round(number) : number, min, max);
    return typeof clamped === "number" && !Number.isNaN(clamped) ? clamped : undefined;
  }

  const raw = Number(text.replace(",", "."));
  const outOfRange =
    text !== "" &&
    !Number.isNaN(raw) &&
    ((min !== undefined && raw < min) || (max !== undefined && raw > max));

  const value = parse(text);

  function change(next: string) {
    if (!pattern.test(next)) return;
    setText(next);
    onChange(parse(next));
  }

  function commit() {
    setText(value === undefined ? "" : String(value));
  }

  function stepBy(direction: 1 | -1, multiplier = 1) {
    const target =
      value === undefined ? min ?? direction * step : value + direction * step * multiplier;
    const next = parse(String(Number(target.toFixed(10))));
    setText(next === undefined ? "" : String(next));
    onChange(next);
  }

  return { text, value, min, max, integer, outOfRange, change, commit, stepBy };
}

export type NumberField = ReturnType<typeof useNumberField>;
export type NumberInputProps = { field: NumberField; label: string };