import { useRef, type KeyboardEvent } from "react";
import { sameValue, type Option } from "./types";

export function useRadioGroup(
  options: Option[],
  value: unknown,
  onChange: (value: unknown) => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.findIndex((o) => sameValue(o, value));
  const focusable = selected >= 0 ? selected : 0;

  const select = (index: number) => {
    const count = options.length;
    if (!count) return;
    const i = (index + count) % count;
    onChange(options[i].value);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[i]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const previous = selected < 0 ? last : selected - 1;
    const targets: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowDown: selected + 1,
      ArrowLeft: previous,
      ArrowUp: previous,
      Home: 0,
      End: last,
    };
    if (!(e.key in targets)) return;
    e.preventDefault();
    select(targets[e.key]);
  };

  return { ref, selected, focusable, select, onKeyDown };
}