import type { ListLayoutProps } from "./types";

export default function StackLayout({ name, items, filled, renderItem }: ListLayoutProps) {
  return (
    <div className="ts-list">
      <p className="ts-list-count">
        {name} · {filled}/{items.length}
      </p>
      <ol className="ts-stack">
        {items.map((value, i) => (
          <li key={i} className="ts-stack-item">
            <span className="ts-stack-index" aria-hidden>
              {i + 1}
            </span>
            <div className="ts-stack-body">{renderItem(value, i)}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}