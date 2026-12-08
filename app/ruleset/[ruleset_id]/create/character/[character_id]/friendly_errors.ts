/**
 * The API (and the rules written by the ruleset) answer in English with
 * technical sentences. This turns the ones we know into sentences that tell
 * the player what to change. Unknown messages are kept as they are.
 */

type Rule = [RegExp, (m: RegExpMatchArray) => string];

const RULES: Rule[] = [
  [/too hight, max value is (-?\d+), current value is (-?\d+)/i, (m) => `Value too high: the maximum is ${m[1]} (you entered ${m[2]}).`],
  [/too low, min value is (-?\d+), current value is (-?\d+)/i, (m) => `Value too low: the minimum is ${m[1]} (you entered ${m[2]}).`],
  [/too long, max lenght is (\d+), current len is (\d+)/i, (m) => `Too long: ${m[1]} at most (there are ${m[2]}).`],
  [/too short, min lenght is (\d+), current len is (\d+)/i, (m) => `Too short: ${m[1]} at least (there are ${m[2]}).`],
  [/invalid ([\w .-]+): can't be null/i, (m) => `"${m[1]}" is required.`],
  [/regex expression not matching/i, () => "This value has an invalid format."],
  [/does not respect tag restrictions/i, () => "This choice is not allowed here."],
  [/starting equipment does not match the class choices\.?\s*(.*)/i, (m) =>
    `The starting equipment does not match your class choices: go back to the Equipment step.${m[1] ? ` (${m[1]})` : ""}`],
  [/(.+) is already known by the character, choose another language/i, (m) =>
    `${m[1]} is already known by the character (from the race or background): choose another language.`],
  [/(.+) is already a proficiency of the character, choose another skill/i, (m) =>
    `${m[1]} is already a proficiency of the character: choose another skill.`],
  [/(.+) grants (.+), already chosen as a skill proficiency of the class or the race: change that skill first/i, (m) =>
    `${m[1]} grants ${m[2]}, already chosen as a skill proficiency of the class or the race: change that skill first.`],
  [/a background cannot grant a skill the character already took/i, () =>
    "A background cannot grant a skill the character already took (class, race)."],
  [/a level (\S+) (.+) cannot learn spells above level (\d+)/i, (m) =>
    `A level ${m[1]} ${m[2]} cannot learn spells above level ${m[3]}.`],
  [/a cantrip can only be chosen once/i, () => "A cantrip can only be chosen once."],
  [/a spell can only be chosen once/i, () => "A spell can only be chosen once."],
  [/a class can only be listed once/i, () => "A class can only be listed once."],
  [/class levels add up to (\d+) but the character level is (\d+)/i, (m) =>
    `Class levels add up to ${m[1]} but the character is level ${m[2]}: make the two match.`],
  [/classes levels sum cannot be higher than the character level/i, () =>
    "The sum of class levels exceeds the character level."],
  [/hit points must be between (\d+) and (\d+)/i, (m) =>
    `Hit points must be between ${m[1]} and ${m[2]}.`],
  [/choose two skills/i, () => "Choose two skills."],
  [/the two skills must be different/i, () => "The two skills must be different."],
  [/choose two abilities for the \+1 bonus/i, () => "Choose two abilities for the +1 bonus."],
  [/the two \+1 bonuses must go to different abilities/i, () => "The two +1 bonuses must go to different abilities."],
  [/the half-elf bonuses must go to abilities other than charisma/i, () =>
    "The half-elf bonuses must go to abilities other than Charisma."],
  [/some sent (nodes|components) are invalid/i, () =>
    "Some steps contain invalid values: fix the ones marked in red and try again."],
  [/failed to parse (node values|components)/i, () =>
    "The data sent is unreadable. Reload the page and try again."],
  [/missing token|invalid token|invalid token claims/i, () => "Your session has expired: sign in again and try once more."],
  [/script execution error|starlark/i, (m) =>
    `A game rule refused these choices. Technical detail: ${m.input ?? ""}`],
  [/failed to fetch|networkerror|load failed/i, () => "Cannot reach the server. Check your connection and try again."],
  [/HTTP 5\d\d/i, () => "The server hit an error. Try again in a moment."],
];

export function friendlyError(raw: string): string {
  const text = raw.trim();
  for (const [pattern, build] of RULES) {
    const match = text.match(pattern);
    if (match) return build(match);
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}
