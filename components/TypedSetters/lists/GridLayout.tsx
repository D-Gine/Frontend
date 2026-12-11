import type { ListLayoutProps } from "./types";

export default function GridLayout({ name, items, filled, renderItem }: ListLayoutProps) {
  return (
    <div className="ts-list">
      <p className="ts-list-count">
        {name} · {filled}/{items.length}
      </p>
      <ol className="ts-grid">
        {items.map((value, i) => (
          <li key={i} className="ts-grid-item">
            <span className="ts-stack-index" aria-hidden>
              {i + 1}
            </span>
            {renderItem(value, i)}
          </li>
        ))}
      </ol>
    </div>
  );
}