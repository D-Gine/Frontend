"use client";

import { useId } from "react";
import { rangeText, type NumberInputProps } from "./useNumberField";

export default function TextNumberInput({ field, label }: NumberInputProps) {
  const { text, min, max, integer, outOfRange, change, commit, stepBy } = field;
  const hintId = useId();
  const hint = rangeText(min, max);

  return (
    <div className="ts-number">
      <input
        className="ts-input ts-input--number"
        type="text"
        inputMode={integer ? "numeric" : "decimal"}
        autoComplete="off"
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        aria-invalid={outOfRange || undefined}
        placeholder="—"
        value={text}
        onChange={(e) => change(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            stepBy(e.key === "ArrowUp" ? 1 : -1, e.shiftKey ? 10 : 1);
          }
          if (e.key === "Enter") commit();
        }}
      />
      {hint && (
        <p id={hintId} className={outOfRange ? "ts-hint ts-hint--warn" : "ts-hint"}>
          {outOfRange ? `${hint} : the value will be corrected` : hint}
        </p>
      )}
    </div>
  );
}