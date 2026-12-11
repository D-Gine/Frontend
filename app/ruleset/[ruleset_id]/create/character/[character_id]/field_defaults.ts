// Free fields of the sheet (name of the player, experience, inspiration, temporary
// hit points, personality): the number fields start at 0 and the text fields suggest the
// texts of the background (SRD), the player can write what they want.
//
// Generated from the SRD data of Database/scripts/fetch_SRD5 (backgrounds.json) and the
// ids of Database/scripts/1_fill_test/creation_9_free_fields.sql. Regenerate it if the
// backgrounds of the ruleset change.
import { getNodeValue, node, nodeList } from "./node_type";

// template id of a step -> value it starts with
export const FIELD_DEFAULTS: Record<string, number> = {
  "a7246117-8d2d-5fb6-adef-a3c6fc26c685": 0,
  "64d27b0a-d329-5d66-bda3-658254c1e49a": 0,
  "764b131f-28e7-5c96-9875-a85d7eab47a1": 0
};

const BACKGROUND_TEMPLATE = "028229bb-6d3d-5f10-9f35-24f08951376f";

// background enum id -> template id of a text step -> suggested texts
const SUGGESTIONS: Record<string, Record<string, string[]>> = {
  "049cce02-6b53-52fd-98a1-321a425fe15f": {
    "4fcd70d7-fbbf-5fd5-be14-126e797fc8e9": [
      "I idolize a particular hero of my faith, and constantly refer to that person's deeds and example.",
      "I can find common ground between the fiercest enemies, empathizing with them and always working toward peace.",
      "I see omens in every event and action. The gods try to speak to us, we just need to listen.",
      "Nothing can shake my optimistic attitude.",
      "I quote (or misquote) sacred texts and proverbs in almost every situation.",
      "I am tolerant (or intolerant) of other faiths and respect (or condemn) the worship of other gods.",
      "I've enjoyed fine food, drink, and high society among my temple's elite. Rough living grates on me.",
      "I've spent so long in the temple that I have little practical experience dealing with people in the outside world."
    ],
    "ca4b6443-6b10-5bbb-abbd-46b0a7cb6954": [
      "Tradition. The ancient traditions of worship and sacrifice must be preserved and upheld.",
      "Charity. I always try to help those in need, no matter what the personal cost.",
      "Change. We must help bring about the changes the gods are constantly working in the world.",
      "Power. I hope to one day rise to the top of my faith's religious hierarchy.",
      "Faith. I trust that my deity will guide my actions. I have faith that if I work hard, things will go well.",
      "Aspiration. I seek to prove myself worthy of my god's favor by matching my actions against his or her teachings."
    ],
    "13d51bdd-a1c3-5bec-8f9e-2153e1e0464d": [
      "I would die to recover an ancient relic of my faith that was lost long ago.",
      "I will someday get revenge on the corrupt temple hierarchy who branded me a heretic.",
      "I owe my life to the priest who took me in when my parents died.",
      "Everything I do is for the common people.",
      "I will do anything to protect the temple where I served.",
      "I seek to preserve a sacred text that my enemies consider heretical and seek to destroy."
    ],
    "39f8659f-9aa1-5299-b3b5-008484fe53d9": [
      "I judge others harshly, and myself even more severely.",
      "I put too much trust in those who wield power within my temple's hierarchy.",
      "My piety sometimes leads me to blindly trust those that profess faith in my god.",
      "I am inflexible in my thinking.",
      "I am suspicious of strangers and expect the worst of them.",
      "Once I pick a goal, I become obsessed with it to the detriment of everything else in my life."
    ]
  }
};

// Suggestions of the step `templateId` for the background chosen in `path`.
export function fieldSuggestions(
  nodes: nodeList,
  path: string[],
  templateId: string,
): string[] | null {
  for (const nid of path) {
    const n: node | undefined = nodes[nid];
    if (!n || n.comp_id !== BACKGROUND_TEMPLATE) continue;
    const value = getNodeValue(n);
    if (typeof value !== "string") return null;
    return SUGGESTIONS[value]?.[templateId] ?? null;
  }
  return null;
}
