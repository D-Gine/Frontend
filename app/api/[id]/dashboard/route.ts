// app/api/[id]/dashboard/route.ts  — MOCK pour les tests.

const LEVEL = "3e4ea0d2-1270-4816-bd30-e9f2108db35d";
const CLASS = "5add1a83-bd43-4385-b04a-c3797138d684";
const BASE_STATS = "4fbb7e27-8e26-47dd-bea1-f687cc4a98db";
const HP = "74460e93-5e8e-4fef-bbb7-0ca529bdef6d";
const SPELL_NODES = [
  "5b76ec32-3f44-402c-80c7-27716cce8492",
  "671736db-cdfc-46b9-8a2e-f20a62b7a36f",
  "2ba21824-d264-55e4-b07e-8129dbd425ab",
  "8fbcd850-380f-5792-a840-015b9e9f0075",
  "8b8fed72-a6b1-5441-b6f7-7aef183b1068",
  "febc3a23-84a5-5ea1-8eed-09b9383f507f",
  "75e91218-554d-524c-bc59-325c929ce07b",
  "7bc2d4a7-6774-5cdd-a2ac-91417b744e08"
]; // Sorcerer, Bard, Cleric, Druid, Paladin, Ranger, Warlock, Wizard
const PATH_NODES = [
  "395d85bf-8fa6-434f-aa8f-933ef245e0eb",
  "86345594-357a-5586-b58e-f965afa881dc",
  "d13f4b0a-ce80-5a3f-9df9-694e037c3fd6",
  "10ce47bc-5bfb-5277-994f-93eb44bd255c"
]; // Barbarian, Fighter, Monk, Rogue

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await params;
  return Response.json({
    body: {
      grafloria: {
        columns: 24,
        static: true,
        options: { gap: 8, sizing: "grow", rowHeight: 40 },
        items: {
          level: {
            x: 0,
            y: 0,
            w: 3,
            h: 3
          },
          class: {
            x: 3,
            y: 0,
            w: 5,
            h: 3
          },
          background: {
            x: 8,
            y: 0,
            w: 8,
            h: 3
          },
          player: {
            x: 16,
            y: 0,
            w: 8,
            h: 3
          },
          race: {
            x: 0,
            y: 3,
            w: 8,
            h: 3
          },
          alignment: {
            x: 8,
            y: 3,
            w: 8,
            h: 3
          },
          xp: {
            x: 16,
            y: 3,
            w: 8,
            h: 3
          },
          abilities: {
            x: 0,
            y: 6,
            w: 4,
            h: 20
          },
          inspiration: {
            x: 4,
            y: 6,
            w: 6,
            h: 2
          },
          proficiency: {
            x: 4,
            y: 8,
            w: 6,
            h: 2
          },
          saves: {
            x: 4,
            y: 10,
            w: 6,
            h: 6
          },
          skills: {
            x: 4,
            y: 16,
            w: 6,
            h: 10
          },
          armor: {
            x: 10,
            y: 6,
            w: 3,
            h: 3
          },
          initiative: {
            x: 13,
            y: 6,
            w: 3,
            h: 3
          },
          speed: {
            x: 16,
            y: 6,
            w: 3,
            h: 3
          },
          hp: {
            x: 10,
            y: 9,
            w: 9,
            h: 4
          },
          temp_hp: {
            x: 10,
            y: 13,
            w: 9,
            h: 2
          },
          hit_dice: {
            x: 10,
            y: 15,
            w: 5,
            h: 3
          },
          death_saves: {
            x: 15,
            y: 15,
            w: 4,
            h: 3
          },
          attacks: {
            x: 10,
            y: 18,
            w: 9,
            h: 8
          },
          traits: {
            x: 19,
            y: 6,
            w: 5,
            h: 4
          },
          ideals: {
            x: 19,
            y: 10,
            w: 5,
            h: 3
          },
          bonds: {
            x: 19,
            y: 13,
            w: 5,
            h: 3
          },
          flaws: {
            x: 19,
            y: 16,
            w: 5,
            h: 3
          },
          features: {
            x: 19,
            y: 19,
            w: 5,
            h: 14
          },
          passive: {
            x: 0,
            y: 26,
            w: 10,
            h: 2
          },
          proficiencies: {
            x: 0,
            y: 28,
            w: 10,
            h: 5
          },
          equipment: {
            x: 10,
            y: 26,
            w: 9,
            h: 7
          }
        },
      },
      blocks: [
        {
          id: "level",
          logo: "N",
          name: "Niveau",
          description: "",
          nodes: [LEVEL],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "class",
          logo: "C",
          name: "Classe",
          description: "",
          nodes: [CLASS],
          inputs: {
            deep: {
              class: { display: "carousel" },
              level: { display: "stepper" },
            },
          },
        },
        {
          id: "background",
          logo: "",
          name: "Historique",
          description: "",
          nodes: []
        },
        {
          id: "player",
          logo: "",
          name: "Nom du joueur",
          description: "",
          nodes: []
        },
        {
          id: "race",
          logo: "R",
          name: "Race",
          description: "",
          nodes: [],
          inputs: {
            deep: {
              class: { display: "carousel" },
            },
          },
        },
        {
          id: "alignment",
          logo: "",
          name: "Alignement",
          description: "",
          nodes: []
        },
        {
          id: "xp",
          logo: "",
          name: "Points d'expérience",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "abilities",
          logo: "S",
          name: "Caractéristiques",
          description: "",
          nodes: [BASE_STATS],
          inputs: {
            deep: {
              class: { display: "carousel" },
            },
          },
        },
        {
          id: "inspiration",
          logo: "",
          name: "Inspiration",
          description: "",
          nodes: []
        },
        {
          id: "proficiency",
          logo: "",
          name: "Bonus de maîtrise",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "saves",
          logo: "",
          name: "Jets de sauvegarde",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "skills",
          logo: "",
          name: "Compétences",
          description: "",
          nodes: [],
          inputs: {
            deep: {
              class: { display: "carousel" },
            },
          },
        },
        {
          id: "armor",
          logo: "",
          name: "CA",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "initiative",
          logo: "",
          name: "Initiative",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "speed",
          logo: "",
          name: "Vitesse",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "hp",
          logo: "♥",
          name: "Points de vie max",
          description: "",
          nodes: [HP],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "temp_hp",
          logo: "",
          name: "Points de vie temporaires",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "hit_dice",
          logo: "",
          name: "Dés de vie",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "death_saves",
          logo: "",
          name: "Jets de sauvegarde contre la mort",
          description: "",
          nodes: [],
          inputs: {
              display: "stepper" ,
          },
        },
        {
          id: "attacks",
          logo: "✦",
          name: "Attaques et sorts",
          description: "",
          nodes: SPELL_NODES,
          inputs: {
              display: "stepper",
          },
        },
        {
          id: "traits",
          logo: "",
          name: "Traits de personnalité",
          description: "",
          nodes: [],
          inputs: {
               display: "stepper",
          },
        },
        {
          id: "ideals",
          logo: "",
          name: "Idéaux",
          description: "",
          nodes: []
        },
        {
          id: "bonds",
          logo: "",
          name: "Liens",
          description: "",
          nodes: []
        },
        {
          id: "flaws",
          logo: "",
          name: "Défauts",
          description: "",
          nodes: []
        },
        {
          id: "features",
          logo: "✧",
          name: "Capacités et traits",
          description: "",
          nodes: PATH_NODES,
          inputs: {
              display: "carousel",
          },
        },
        {
          id: "passive",
          logo: "",
          name: "Sagesse (Perception) passive",
          description: "",
          nodes: []
        },
        {
          id: "proficiencies",
          logo: "",
          name: "Autres maîtrises et langues",
          description: "",
          nodes: []
        },
        {
          id: "equipment",
          logo: "",
          name: "Équipement",
          description: "",
          nodes: []
        }
      ],
            theme: {
        colors: {
          paper: "rgba(250, 244, 228, .96)",
          locked: "rgba(228, 214, 182, .9)",
          gold: "#8f6f3a",
          seal: "#8a1f1a",
          accent: "#7a1f14",
          ink: "#2a1a14",
        },
        fonts: {
          body: "'Cormorant Garamond', Georgia, serif",
          heading: "'Cinzel', Georgia, serif",
        },
      },
    },
  });
}
