"use client";
import OptionTile from "./OptionTile";
import { useRadioGroup } from "./useRadioGroup";
import type { ChooserProps } from "./types";

export default function CardsChooser({ options, value, onChange, label }: ChooserProps) {
  const { ref, selected, focusable, select, onKeyDown } = useRadioGroup(options, value, onChange);

  return (
    <div ref={ref} role="radiogroup" aria-label={label} className="ts-cards" onKeyDown={onKeyDown}>
      {options.map((option, i) => (
        <OptionTile
          key={option.key}
          option={option}
          selected={i === selected}
          focusable={i === focusable}
          onSelect={() => select(i)}
        />
      ))}
    </div>
  );
}