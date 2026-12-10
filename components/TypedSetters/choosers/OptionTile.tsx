import { Check } from "lucide-react";
import { summaryOf } from "./description";
import { OptionIcon } from "./icons";
import type { Option } from "./types";

export default function OptionTile({
  option,
  selected,
  focusable,
  onSelect,
}: {
  option: Option;
  selected: boolean;
  focusable: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={focusable ? 0 : -1}
      className="ts-tile"
      title={option.description ? summaryOf(option.description) : undefined}
      onClick={onSelect}
    >
      <OptionIcon icon={option.icon} label={option.label} />
      <span className="ts-tile-label">{option.label}</span>
      {option.description && <span className="ts-tile-desc">{summaryOf(option.description)}</span>}
      {selected && (
        <span className="ts-tile-check" aria-hidden>
          <Check size={14} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}