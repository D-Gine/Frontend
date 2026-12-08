import { Glyph, artFor, glyphCredit } from "./icons";
import { parseDescription } from "./description";
import { cleanLabel, type Option } from "./types";
import type { ReactNode } from "react";

// The full sheet of the selected choice: illustration (or emblem), summary,
// quick facts and longer sections. Nothing is rendered when there is nothing
// more to say than what the tile already shows.
export default function OptionDetail({ option, footer }: { option: Option; footer?: ReactNode }) {
  const { summary, facts, sections } = parseDescription(option.description);
  const art = artFor(option.label);
  const credit = art ? undefined : glyphCredit(option.icon);
  if (!footer && facts.length === 0 && sections.length === 0 && !credit && !art) return null;

  return (
    <article
      className={`ts-detail${art ? " ts-detail--art" : ""}`}
      aria-live="polite"
      aria-label={`Details: ${option.label}`}
    >
      {art && <img className="ts-detail-art" src={art} alt="" loading="lazy" decoding="async" />}

      <div className="ts-detail-main">
        <header className="ts-detail-head">
          {!art && <Glyph icon={option.icon} className="ts-detail-glyph" />}
          <div>
            <h4 className="ts-detail-title">{cleanLabel(option.label)}</h4>
            {summary && <p className="ts-detail-summary">{summary}</p>}
          </div>
        </header>

        {facts.length > 0 && (
          <dl className="ts-detail-facts">
            {facts.map((fact) => (
              <div key={fact.label} className={`ts-detail-fact${fact.value.length > 60 ? " ts-detail-fact--wide" : ""}`}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {sections.map((section, i) => (
          <section key={i} className="ts-detail-section">
            {section.title && <h5>{section.title}</h5>}
            {section.text.split("\n").map((line, j) => (
              <p key={j}>{line}</p>
            ))}
          </section>
        ))}

        {credit && <p className="ts-detail-credit">{credit}</p>}
        {footer}
      </div>
    </article>
  );
}
