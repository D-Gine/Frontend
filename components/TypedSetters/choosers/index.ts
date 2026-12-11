import type { ComponentType } from "react";
import CardsChooser from "./CardsChooser";
import CarouselChooser from "./CarouselChooser";
import DropdownChooser from "./DropdownChooser";
import SlideChooser from "./SlideChooser";
import type { ChooserProps } from "./types";

const CHOOSERS: Record<string, ComponentType<ChooserProps>> = {
  dropdown: DropdownChooser,
  carousel: CarouselChooser,
  cards: CardsChooser,
  slides: SlideChooser,
};

export function getChooser(display: unknown): ComponentType<ChooserProps> {
  return CHOOSERS[String(display)] ?? DropdownChooser;
}