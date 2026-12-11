"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import OptionTile from "./OptionTile";
import { useRadioGroup } from "./useRadioGroup";
import type { ChooserProps } from "./types";

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

export default function CarouselChooser({ options, value, onChange, label }: ChooserProps) {
  const { ref, selected, focusable, select, onKeyDown } = useRadioGroup(options, value, onChange);
  const [edges, setEdges] = useState({ start: true, end: true });

  const updateEdges = useCallback(() => {
    const track = ref.current;
    if (!track) return;
    setEdges({
      start: track.scrollLeft <= 1,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 1,
    });
  }, [ref]);

  useEffect(() => {
    updateEdges();
    const track = ref.current;
    if (!track) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => observer.disconnect();
  }, [ref, updateEdges, options.length]);

  useEffect(() => {
    if (selected < 0) return;
    ref.current
      ?.querySelectorAll<HTMLElement>('[role="radio"]')
      [selected]?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest", inline: "center" });
  }, [ref, selected]);

  const scroll = (direction: 1 | -1) => {
    const track = ref.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: scrollBehavior() });
  };

  return (
    <div className="ts-carousel">
      <button
        type="button"
        className="ts-arrow"
        onClick={() => scroll(-1)}
        disabled={edges.start}
        aria-label="Previous options"
      >
        <ChevronLeft aria-hidden />
      </button>

      <div
        ref={ref}
        role="radiogroup"
        aria-label={label}
        className="ts-carousel-track"
        onScroll={updateEdges}
        onKeyDown={onKeyDown}
      >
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

      <button
        type="button"
        className="ts-arrow"
        onClick={() => scroll(1)}
        disabled={edges.end}
        aria-label="Next options"
      >
        <ChevronRight aria-hidden />
      </button>
    </div>
  );
}