"use client";

import { useId } from "react";
import { Minus, Plus } from "lucide-react";
import { rangeText, type NumberInputProps } from "./useNumberField";

export default function StepperNumberInput({ field, label }: NumberInputProps) {
  const { text, value, min, max, integer, outOfRange, change, commit, stepBy} = field;
  const hintId = useId();
  const hint = rangeText(min, max);

  return (
    <div className="ts-number">
      <div className="ts-stepper" role="group" aria-label={label}>
        <button
          type="button"
          className="ts-icon-btn"
          aria-label={`Decrease ${label}`}
          disabled={value !== undefined && min !== undefined && value <= min}
          onClick={() => stepBy(-1)}
        >
          <Minus size={18} aria-hidden />
        </button>
        <input
          className="ts-input ts-stepper-value"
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
        <button
          type="button"
          className="ts-icon-btn"
          aria-label={`Increase ${label}`}
          disabled={value !== undefined && max !== undefined && value >= max}
          onClick={() => stepBy(1)}
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
      {hint && (
        <p id={hintId} className={outOfRange ? "ts-hint ts-hint--warn" : "ts-hint"}>
          {outOfRange ? `${hint} : the value will be corrected` : hint}
        </p>
      )}
    </div>
  );
}