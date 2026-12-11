"use client";
import { useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import OptionDetail from "./OptionDetail";
import { sameValue, type ChooserProps } from "./types";

// One choice per slide, as big as the window: its illustration, facts and text.
// The arrows (or the left / right keys) move between the slides without
// choosing anything; the button of a slide chooses it.
export default function SlideChooser({ options, value, onChange, label }: ChooserProps) {
  const chosen = options.findIndex((o) => sameValue(o, value));
  // the slide is remembered by its key: the list shrinks when another line of
  // a list already took one of the choices
  const [activeKey, setActiveKey] = useState<string | undefined>(
    chosen >= 0 ? options[chosen].key : undefined,
  );
  const [direction, setDirection] = useState<1 | -1>(1);

  const count = options.length;
  const found = options.findIndex((o) => o.key === activeKey);
  const index = found >= 0 ? found : Math.max(chosen, 0);
  const option = options[index];
  if (!option) return null;

  const go = (to: number) => {
    const next = (to + count) % count;
    setDirection(to > index ? 1 : -1);
    setActiveKey(options[next].key);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else return;
    e.preventDefault();
  };

  const isChosen = index === chosen;

  // swipe: a finger (or a pen) dragged sideways, or two fingers on a trackpad
  const touch = useRef<{ x: number; y: number } | null>(null);
  const wheelLock = useRef(0);
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    touch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || count < 2) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1));
  };
  const onWheel = (e: WheelEvent) => {
    if (count < 2 || Math.abs(e.deltaX) < 30 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) return;
    const now = Date.now();
    if (now < wheelLock.current) return;
    wheelLock.current = now + 450;
    go(index + (e.deltaX > 0 ? 1 : -1));
  };

  return (
    <div
      className="ts-slides"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <div
        key={option.key}
        className={`ts-slide ts-slide--${direction > 0 ? "next" : "prev"}${isChosen ? " ts-slide--chosen" : ""}`}
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} / ${count} : ${option.label}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (touch.current = null)}
        onWheel={onWheel}
      >
        <div className="ts-slide-body">
          <OptionDetail option={option} />
        </div>
        <div className="ts-slide-foot">
          <button
            type="button"
            className="ts-arrow"
            onClick={() => go(index - 1)}
            disabled={count < 2}
            aria-label="Previous"
          >
            <ChevronLeft aria-hidden />
          </button>
          <button
            type="button"
            className="ts-slide-choose"
            onClick={() => onChange(option.value)}
            aria-pressed={isChosen}
          >
            {isChosen ? (
              <>
                <Check size={16} strokeWidth={3} aria-hidden /> Chosen
              </>
            ) : (
              "Choose"
            )}
          </button>
          <button
            type="button"
            className="ts-arrow"
            onClick={() => go(index + 1)}
            disabled={count < 2}
            aria-label="Next"
          >
            <ChevronRight aria-hidden />
          </button>
        </div>
      </div>

      <div className="ts-slides-dots" role="group" aria-label="Go to">
        {options.map((o, i) => (
          <button
            key={o.key}
            type="button"
            className={`ts-dot${i === index ? " ts-dot--active" : ""}${i === chosen ? " ts-dot--chosen" : ""}`}
            onClick={() => go(i)}
            aria-label={o.label}
            aria-current={i === index}
            title={o.label}
          />
        ))}
      </div>
    </div>
  );
}
