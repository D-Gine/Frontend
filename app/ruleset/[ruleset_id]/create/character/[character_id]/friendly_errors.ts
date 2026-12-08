/**
 * The API (and the rules written by the ruleset) answer in English with
 * technical sentences. This turns the ones we know into sentences that tell
 * the player what to change. Unknown messages are kept as they are.
 */

type Rule = [RegExp, (m: RegExpMatchArray) => string];

const RULES: Rule[] = [
  [/too hight, max value is (-?\d+), current value is (-?\d+)/i, (m) => `Valeur trop élevée : le maximum est ${m[1]} (tu as mis ${m[2]}).`],
  [/too low, min value is (-?\d+), current value is (-?\d+)/i, (m) => `Valeur trop basse : le minimum est ${m[1]} (tu as mis ${m[2]}).`],
  [/too long, max lenght is (\d+), current len is (\d+)/i, (m) => `Trop long : ${m[1]} au maximum (il y en a ${m[2]}).`],
  [/too short, min lenght is (\d+), current len is (\d+)/i, (m) => `Trop court : ${m[1]} au minimum (il y en a ${m[2]}).`],
  [/invalid ([\w .-]+): can't be null/i, (m) => `« ${m[1]} » est obligatoire.`],
  [/regex expression not matching/i, () => "Le format de cette valeur n'est pas valide."],
  [/does not respect tag restrictions/i, () => "Ce choix n'est pas autorisé ici."],
  [/starting equipment does not match the class choices\.?\s*(.*)/i, (m) =>
    `L'équipement de départ ne correspond pas aux choix de ta classe : reprends l'étape Équipement.${m[1] ? ` (${m[1]})` : ""}`],
  [/(.+) is already known by the character, choose another language/i, (m) =>
    `${m[1]} est déjà connue du personnage (par sa race ou son historique) : choisis une autre langue.`],
  [/(.+) is already a proficiency of the character, choose another skill/i, (m) =>
    `${m[1]} est déjà maîtrisée par le personnage : choisis une autre compétence.`],
  [/(.+) grants (.+), already chosen as a skill proficiency of the class or the race: change that skill first/i, (m) =>
    `${m[1]} donne ${m[2]}, déjà choisie comme compétence de la classe ou de la race : change d'abord cette compétence.`],
  [/a background cannot grant a skill the character already took/i, () =>
    "L'historique ne peut pas donner une compétence que le personnage a déjà prise (classe, race)."],
  [/a level (\S+) (.+) cannot learn spells above level (\d+)/i, (m) =>
    `Un·e ${m[2]} de niveau ${m[1]} ne peut pas apprendre de sorts au-dessus du niveau ${m[3]}.`],
  [/a cantrip can only be chosen once/i, () => "Un même tour de magie ne peut être choisi qu'une fois."],
  [/a spell can only be chosen once/i, () => "Un même sort ne peut être choisi qu'une fois."],
  [/a class can only be listed once/i, () => "Une classe ne peut apparaître qu'une fois."],
  [/class levels add up to (\d+) but the character level is (\d+)/i, (m) =>
    `Les niveaux de classe font ${m[1]} alors que le personnage est niveau ${m[2]} : fais correspondre les deux.`],
  [/classes levels sum cannot be higher than the character level/i, () =>
    "La somme des niveaux de classe dépasse le niveau du personnage."],
  [/hit points must be between (\d+) and (\d+)/i, (m) =>
    `Les points de vie doivent être compris entre ${m[1]} et ${m[2]}.`],
  [/choose two skills/i, () => "Choisis deux compétences."],
  [/the two skills must be different/i, () => "Les deux compétences doivent être différentes."],
  [/choose two abilities for the \+1 bonus/i, () => "Choisis deux caractéristiques pour le bonus de +1."],
  [/the two \+1 bonuses must go to different abilities/i, () => "Les deux bonus de +1 doivent aller à des caractéristiques différentes."],
  [/the half-elf bonuses must go to abilities other than charisma/i, () =>
    "Les bonus du demi-elfe doivent aller à d'autres caractéristiques que le Charisme."],
  [/some sent (nodes|components) are invalid/i, () =>
    "Certaines étapes contiennent des valeurs invalides : corrige celles marquées en rouge puis réessaie."],
  [/failed to parse (node values|components)/i, () =>
    "Les données envoyées sont illisibles. Recharge la page puis réessaie."],
  [/missing token|invalid token|invalid token claims/i, () => "Ta session a expiré : reconnecte-toi puis réessaie."],
  [/script execution error|starlark/i, (m) =>
    `Une règle du jeu a refusé ces choix. Détail technique : ${m.input ?? ""}`],
  [/failed to fetch|networkerror|load failed/i, () => "Impossible de joindre le serveur. Vérifie ta connexion puis réessaie."],
  [/HTTP 5\d\d/i, () => "Le serveur a rencontré une erreur. Réessaie dans un instant."],
];

export function friendlyError(raw: string): string {
  const text = raw.trim();
  for (const [pattern, build] of RULES) {
    const match = text.match(pattern);
    if (match) return build(match);
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}
