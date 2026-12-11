import type { ComponentType } from "react";
import GridLayout from "./GridLayout";
import StackLayout from "./StackLayout";
import type { ListLayoutProps } from "./types";

const LAYOUTS: Record<string, ComponentType<ListLayoutProps>> = {
  stack: StackLayout,
  grid: GridLayout,
};

export function getListLayout(display: unknown): ComponentType<ListLayoutProps> {
  return LAYOUTS[String(display)] ?? StackLayout;
}