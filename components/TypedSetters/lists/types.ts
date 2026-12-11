import type { ReactNode } from "react";

export type ListLayoutProps = {
  name: string;
  items: unknown[];
  filled: number;
  renderItem: (value: unknown, index: number) => ReactNode;
};