import { Glyph, glyphCredit } from "./icons";
import { parseDescription } from "./description";
import type { Option } from "./types";

// The full sheet of the selected choice: emblem, summary, quick facts and
// longer sections. Nothing is rendered when there is nothing more to say than
// what the tile already shows.
export default function OptionDetail({ option }: { option: Option }) {
  const { summary, facts, sections } = parseDescription(option.description);
  const credit = glyphCredit(option.icon);
  if (facts.length === 0 && sections.length === 0 && !credit) return null;

  return (
    <article className="ts-detail" aria-live="polite" aria-label={`Details: ${option.label}`}>
      <header className="ts-detail-head">
        <Glyph icon={option.icon} className="ts-detail-glyph" />
        <div>
          <h4 className="ts-detail-title">{option.label}</h4>
          {summary && <p className="ts-detail-summary">{summary}</p>}
        </div>
      </header>

      {facts.length > 0 && (
        <dl className="ts-detail-facts">
          {facts.map((fact) => (
            <div key={fact.label} className="ts-detail-fact">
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
    </article>
  );
}
