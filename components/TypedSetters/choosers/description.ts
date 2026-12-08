// A description coming from the database is laid out in blocks separated by a
// blank line:
//   - the first block is a short summary (shown on the tile);
//   - a block of "Key: value" lines holds quick facts;
//   - a block starting with "## Title" is a longer section;
//   - any other block is a plain paragraph.
export type Fact = { label: string; value: string };
export type Section = { title?: string; text: string };
export type ParsedDescription = {
  summary: string;
  facts: Fact[];
  sections: Section[];
};

const FACT = /^([A-Z][A-Za-z' ]{1,28}): (.+)$/;

export function parseDescription(raw: string | undefined | null): ParsedDescription {
  const blocks = (raw ?? "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const summary = blocks.shift() ?? "";
  const facts: Fact[] = [];
  const sections: Section[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim());
    if (block.startsWith("## ")) {
      const [title, ...text] = lines;
      sections.push({ title: title.replace(/^##\s*/, ""), text: text.join("\n") });
    } else if (lines.every((l) => FACT.test(l))) {
      for (const line of lines) {
        const [, label, value] = FACT.exec(line)!;
        facts.push({ label, value });
      }
    } else {
      sections.push({ text: lines.join("\n") });
    }
  }

  return { summary, facts, sections };
}

// What a tile shows: the summary only, however long the full text is.
export function summaryOf(raw: string | undefined | null): string {
  return parseDescription(raw).summary;
}
