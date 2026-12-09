// An icon for an item of the equipment, from its name. The enums of the
// equipment carry no category on the front side, so the SRD names are sorted by
// the rules below (the first rule that matches wins). Unknown names get a
// generic icon.
import {
  Apple,
  Backpack,
  Bed,
  Bell,
  BookOpen,
  Bomb,
  Container,
  Cross,
  Crosshair,
  Dices,
  Drum,
  Fish,
  Flame,
  FlaskConical,
  Gem,
  Hammer,
  Hourglass,
  Link,
  Lock,
  Music,
  Package,
  PawPrint,
  Pen,
  Pickaxe,
  Ruler,
  Scale,
  ScrollText,
  Search,
  Shield,
  Ship,
  Shirt,
  ShoppingBag,
  Sword,
  Swords,
  Telescope,
  Tent,
  Truck,
  Utensils,
  Wand,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const RULES: [RegExp, LucideIcon][] = [
  // animals, mounts and vehicles first ("Horse, riding" is no weapon...)
  [/^(animal feed|stabling)/i, Apple],
  [/^(camel|donkey|elephant|mastiff|mule|pony|warhorse|horse\b|saddle|bit and bridle)/i, PawPrint],
  [/^(galley|keelboat|longship|rowboat|sailing ship|warship)/i, Ship],
  [/^(carriage|cart\b|chariot|sled|wagon)/i, Truck],
  // armor, barding included
  [/^barding|armor|mail|breastplate|shield|chain shirt|studded leather/i, Shield],
  // tools that look like weapons
  [/^(spike|hammer\b|crowbar|piton|block and tackle|grappling hook|ram, portable|whetstone)/i, Hammer],
  [/^(pick, miner|shovel)/i, Pickaxe],
  // weapons
  [/bow\b|crossbow|sling$|blowgun|dart$|^arrow|bolt|needle|bullet|^net$|quiver/i, Crosshair],
  [/sword|dagger|rapier|scimitar|sickle|axe\b|knife|glaive|halberd|pike|spear|lance|trident|javelin|whip/i, Sword],
  [/club|mace|flail|maul|morningstar|warhammer|light hammer|war pick|quarterstaff/i, Swords],
  // instruments and games
  [/^drum/i, Drum],
  [/^(bagpipes|dulcimer|flute|horn|lute|lyre|pan flute|shawm|viol)/i, Music],
  [/^(dice set|playing card set)/i, Dices],
  // tools and kits
  [/supplies|tools|utensils|\bkit\b/i, Wrench],
  // paper and ink, before the containers ("Case, map or scroll")
  [/^ink pen/i, Pen],
  [/^(paper|parchment|case, map|ink|sealing wax|chalk)/i, ScrollText],
  // bags and containers
  [/ pack$/i, Backpack],
  [/^(backpack|sack|pouch|little bag|basket|saddlebags|waterskin)/i, ShoppingBag],
  [/^(barrel|bucket|chest|jug|pot, iron|flask or tankard|bottle|vial|case)/i, Container],
  // clothes
  [/^(clothes|robes|vestments)/i, Shirt],
  // magic and faith
  [/^(emblem|reliquary|holy water|censer|block of incense|alms box)/i, Cross],
  [/^(orb|rod|wand|yew wand|staff|wooden staff|totem|sprig of mistletoe|component pouch)/i, Wand],
  [/^(amulet|crystal|signet ring)/i, Gem],
  [/^(spellbook|book)/i, BookOpen],
  // potions, poisons, traps
  [/^(acid|alchemist's fire|oil|antitoxin|perfume|poison|soap)/i, FlaskConical],
  [/^(caltrops|ball bearings|hunting trap)/i, Bomb],
  // light, camp, food
  [/^(candle|lamp|lantern|torch|tinderbox)/i, Flame],
  [/^rations/i, Utensils],
  [/^(bedroll|blanket)/i, Bed],
  [/^tent/i, Tent],
  [/^(bell|signal whistle)/i, Bell],
  [/^fishing tackle/i, Fish],
  [/^(chain|rope|string|manacles)/i, Link],
  [/^(ladder|pole)/i, Ruler],
  [/^lock/i, Lock],
  [/^(abacus|scale)/i, Scale],
  [/^hourglass/i, Hourglass],
  [/^magnifying glass/i, Search],
  [/^spyglass/i, Telescope],
];

export function equipmentIcon(name: string): LucideIcon {
  const n = name.trim();
  for (const [re, icon] of RULES) if (re.test(n)) return icon;
  return Package;
}
